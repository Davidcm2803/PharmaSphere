import secrets
import time
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from jwt import PyJWTError
from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.core import cache
from app.core.config import settings
from app.models.customer_model import Cliente
from app.models.user_model import Usuario

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

# Respaldo en memoria para revocación de tokens cuando Redis no está disponible
_revoked_jtis: dict[str, float] = {}


# Error de negocio al entrar con Firebase. El mensaje se le muestra al usuario
class FirebaseAuthError(Exception):
    pass


# Se lanza cuando se intenta enlazar un perfil Cliente existente sin correo verificado
class EmailVerificationRequiredError(Exception):
    pass


def _prune_revoked_jtis(now: float) -> None:
    expired = [jti for jti, exp_ts in _revoked_jtis.items() if exp_ts <= now]
    for jti in expired:
        _revoked_jtis.pop(jti, None)


# Contrasenas
def hash_password(password: str) -> str:
    return pwd_context.hash(password)


# Un usuario de Firebase o invitado sin clave real no tiene password_hash valido
def verify_password(plain_password: str, hashed_password: Optional[str]) -> bool:
    if not hashed_password:
        return False
    return pwd_context.verify(plain_password, hashed_password)


# Tokens JWT
def create_access_token(user: Usuario) -> str:
    now = datetime.now(timezone.utc)
    expire = now + timedelta(minutes=settings.access_token_expire_minutes)
    payload = {
        "sub": str(user.id_usuario),
        "rol": user.rol,
        "jti": uuid.uuid4().hex,
        "iat": now,
        "exp": expire,
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def revoke_token(payload: Optional[dict]) -> None:
    if not payload:
        return
    jti = payload.get("jti")
    exp = payload.get("exp")
    if not jti:
        return
    now = time.time()
    try:
        exp_ts = float(exp) if exp is not None else now + settings.access_token_expire_minutes * 60
    except (TypeError, ValueError):
        exp_ts = now + settings.access_token_expire_minutes * 60
    ttl = int(exp_ts - now)
    if ttl <= 0:
        return
    _prune_revoked_jtis(now)
    _revoked_jtis[str(jti)] = exp_ts
    cache.set_json(f"revoked:jti:{jti}", True, ttl=ttl)


def is_token_revoked(jti: Optional[str]) -> bool:
    if not jti:
        return False
    now = time.time()
    exp_ts = _revoked_jtis.get(str(jti))
    if exp_ts is not None:
        if exp_ts > now:
            return True
        _revoked_jtis.pop(str(jti), None)
    return bool(cache.get_json(f"revoked:jti:{jti}"))


# Devuelve el payload o None si el token es invalido, expiro o fue revocado
def decode_access_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, settings.secret_key, algorithms=[settings.algorithm])
    except PyJWTError:
        return None
    if is_token_revoked(payload.get("jti")):
        return None
    return payload


# Usuarios
def get_user_by_email(db: Session, correo: str) -> Optional[Usuario]:
    return db.query(Usuario).filter(Usuario.correo == correo.lower()).first()


def get_user_by_id(db: Session, user_id: int) -> Optional[Usuario]:
    return db.query(Usuario).filter(Usuario.id_usuario == user_id).first()


def get_user_by_firebase_uid(db: Session, uid: str) -> Optional[Usuario]:
    return db.query(Usuario).filter(Usuario.firebase_uid == uid).first()


# Enlaza con un cliente existente solo si la propiedad del correo fue verificada;
# de lo contrario, crea un registro nuevo y rechaza enlazar uno existente.
def _get_or_create_cliente(
    db: Session, nombre: str, correo: str, *, allow_link_existing: bool = False
) -> Cliente:
    cliente = db.query(Cliente).filter(Cliente.correo == correo).first()
    if cliente is not None:
        if not allow_link_existing:
            raise EmailVerificationRequiredError(
                "Debes verificar tu correo antes de vincular una cuenta existente"
            )
        return cliente
    cliente = Cliente(nombre=nombre, correo=correo)
    db.add(cliente)
    db.flush()
    return cliente


# Crea un usuario. Si es cliente, tambien crea o enlaza su registro en la tabla cliente
def create_user(
    db: Session,
    *,
    nombre: str,
    correo: str,
    password: Optional[str] = None,
    firebase_uid: Optional[str] = None,
    rol: str = "cliente",
    email_verified: bool = False,
) -> Usuario:
    correo = correo.lower()
    user = Usuario(
        firebase_uid=firebase_uid,
        nombre=nombre,
        correo=correo,
        password_hash=hash_password(password) if password else None,
        rol=rol,
    )
    if rol == "cliente":
        user.id_cliente = _get_or_create_cliente(
            db, nombre, correo, allow_link_existing=email_verified
        ).id_cliente
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# Usuario creado por el admin. Se guarda un password_hash aleatorio que nadie conoce para cumplir el CHECK chk_usuario_auth. La persona entra luego por Firebase
# y el login por correo la vincula (firebase_uid se llena en el primer ingreso)
def invite_user(
    db: Session,
    *,
    nombre: str,
    correo: str,
    rol: str,
    id_empleado: Optional[int] = None,
) -> Usuario:
    correo = correo.lower()
    user = Usuario(
        nombre=nombre,
        correo=correo,
        rol=rol,
        id_empleado=id_empleado,
        password_hash=hash_password(secrets.token_urlsafe(32)),
    )
    if rol == "cliente":
        user.id_cliente = _get_or_create_cliente(
            db, nombre, correo, allow_link_existing=True
        ).id_cliente
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


# Login local (admin o empleado creados con contrasena)
def authenticate_user(db: Session, correo: str, password: str) -> Optional[Usuario]:
    user = get_user_by_email(db, correo)
    if not user or not user.activo:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


# Firebase
# Busca por firebase_uid, luego por correo (solo si esta verificado) y,
# si no existe, crea un cliente nuevo (enlazando cliente existente solo si email_verified=True)
def login_with_firebase(db: Session, claims: dict, nombre: Optional[str]) -> Usuario:
    uid = claims["uid"]
    correo = (claims.get("email") or "").lower()
    if not correo:
        raise FirebaseAuthError("La cuenta de Firebase no tiene correo asociado")

    user = get_user_by_firebase_uid(db, uid)
    if user is not None:
        return user

    user = get_user_by_email(db, correo)
    if user is not None:
        if user.firebase_uid and user.firebase_uid != uid:
            raise FirebaseAuthError("Este correo ya está vinculado a otra cuenta")
        if not claims.get("email_verified"):
            raise FirebaseAuthError(
                "Debes verificar tu correo antes de vincular una cuenta existente"
            )
        user.firebase_uid = uid
        db.commit()
        db.refresh(user)
        return user

    display_name = (claims.get("name") or nombre or correo.split("@")[0]).strip()
    if len(display_name) < 2:
        display_name = correo.split("@")[0]
    try:
        return create_user(
            db,
            nombre=display_name,
            correo=correo,
            firebase_uid=uid,
            rol="cliente",
            email_verified=bool(claims.get("email_verified")),
        )
    except EmailVerificationRequiredError as exc:
        raise FirebaseAuthError(str(exc)) from exc