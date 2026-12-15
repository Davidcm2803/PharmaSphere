from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.rate_limit import limiter
from app.db.session import get_db
from app.dependencies.auth_dependencies import (
    bearer_scheme,
    extract_token,
    get_current_user,
    require_role,
)
from app.models.user_model import Usuario
from app.schemas.user_schema import (
    FirebaseLogin,
    TokenOut,
    UserCreateAdmin,
    UserLogin,
    UserOut,
    UserRegister,
)
from app.services import auth_service, firebase_service

router = APIRouter()


def _set_auth_cookie(response: Response, token: str) -> None:
    is_prod = settings.environment.lower() == "production"
    samesite = settings.cookie_samesite.lower()
    response.set_cookie(
        key=settings.cookie_name,
        value=token,
        httponly=True,
        secure=is_prod or samesite == "none",
        samesite=samesite,
        max_age=settings.access_token_expire_minutes * 60,
        path="/",
    )


# Registro publico: siempre crea clientes y nunca enlaza perfiles existentes sin verificar correo
@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
def register(request: Request, data: UserRegister, db: Session = Depends(get_db)):
    if auth_service.get_user_by_email(db, data.correo):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No fue posible completar el registro con ese correo",
        )
    try:
        return auth_service.create_user(
            db,
            nombre=data.nombre,
            correo=data.correo,
            password=data.password,
            rol="cliente",
            email_verified=False,
        )
    except auth_service.EmailVerificationRequiredError:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="No fue posible completar el registro con ese correo",
        )


# Login local con correo y contrasena (admin y empleados creados sin Firebase)
@router.post("/login", response_model=TokenOut)
@limiter.limit("10/minute")
def login(
    request: Request,
    response: Response,
    data: UserLogin,
    db: Session = Depends(get_db),
):
    user = auth_service.authenticate_user(db, data.correo, data.password)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
    request.state.usuario_id = user.id_usuario
    token = auth_service.create_access_token(user)
    _set_auth_cookie(response, token)
    return TokenOut(access_token=token, user=user)


# Intercambia un idToken de Firebase por el JWT propio de la app
@router.post("/firebase", response_model=TokenOut)
@limiter.limit("10/minute")
def firebase_login(
    request: Request,
    response: Response,
    data: FirebaseLogin,
    db: Session = Depends(get_db),
):
    try:
        claims = firebase_service.verify_firebase_token(data.id_token)
    except firebase_service.InvalidFirebaseToken:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token de Firebase inválido o expirado",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        user = auth_service.login_with_firebase(db, claims, data.nombre)
    except auth_service.FirebaseAuthError as exc:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail=str(exc))

    if not user.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Usuario deshabilitado"
        )

    request.state.usuario_id = user.id_usuario
    token = auth_service.create_access_token(user)
    _set_auth_cookie(response, token)
    return TokenOut(access_token=token, user=user)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(
    request: Request,
    response: Response,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
):
    token = extract_token(request, credentials)
    if token:
        payload = auth_service.decode_access_token(token)
        if payload:
            auth_service.revoke_token(payload)
    response.delete_cookie(key=settings.cookie_name, path="/")
    return None


@router.get("/me", response_model=UserOut)
def me(current_user: Usuario = Depends(get_current_user)):
    return current_user

#Solo admin (401 sin token, 403 si no es admin)
@router.get("/users", response_model=List[UserOut])
def list_users(
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    return db.query(Usuario).order_by(Usuario.id_usuario).all()

#Solo admin: da acceso a una persona agregando su correo y su rol.
#Cuando entre con Firebase, el backend la vincula por correo
@router.post("/users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user_admin(
    data: UserCreateAdmin,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    if auth_service.get_user_by_email(db, data.correo):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe un usuario con ese correo",
        )
    return auth_service.invite_user(
        db,
        nombre=data.nombre,
        correo=data.correo,
        rol=data.rol.value,
        id_empleado=data.id_empleado,
    )