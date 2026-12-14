from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, Request, Response, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.rate_limit import limiter
from app.db.session import get_db
from app.dependencies.auth_dependencies import require_role
from app.models.user_model import Usuario
from app.schemas.recipe_schema import (
    MAX_CANTIDAD,
    MyRecipeOut,
    RecipeApprove,
    RecipeCreate,
    RecipeOut,
    RecipeReject,
    RecipeState,
    RecipeUpdate,
)
from app.services import recipe_service
from app.utils.pagination import Page, PageParams, build_page, get_page_params

router = APIRouter()


def _not_found() -> HTTPException:
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receta no encontrada")


# Excepción del servicio -> HTTPException (400 dato inválido, 409 receta usada)
def _http_error(exc: Exception) -> HTTPException:
    codigo = (
        status.HTTP_409_CONFLICT
        if isinstance(exc, recipe_service.RecipeLockedError)
        else status.HTTP_400_BAD_REQUEST
    )
    return HTTPException(status_code=codigo, detail=str(exc))


# Panel y POS: ?cedula + ?id_producto + ?estado=vigente sirve para validar una receta
# en el mostrador. ?solo_vigentes=true deja solo las recetas utilizables hoy
@router.get("", response_model=Page[RecipeOut])
def list_recipes(
    id_cliente: Optional[int] = Query(None, ge=1),
    cedula: Optional[str] = Query(None, max_length=50, description="Cédula exacta del cliente"),
    id_producto: Optional[int] = Query(None, ge=1),
    estado: Optional[RecipeState] = None,
    solo_vigentes: bool = Query(False, description="Solo recetas utilizables hoy"),
    params: PageParams = Depends(get_page_params),
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    items, total = recipe_service.list_recipes(
        db,
        id_cliente=id_cliente,
        cedula=cedula,
        id_producto=id_producto,
        estado=estado,
        solo_vigentes=solo_vigentes,
        params=params,
    )
    return build_page(items, total, params)


@router.post("", response_model=RecipeOut, status_code=status.HTTP_201_CREATED)
def create_recipe(
    data: RecipeCreate,
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    try:
        receta = recipe_service.create_recipe(db, data)
    except recipe_service.InvalidRecipeError as exc:
        raise _http_error(exc) from None
    return recipe_service.get_recipe_out(db, receta.id_receta)


@router.get("/me", response_model=Page[MyRecipeOut], summary="Mis recetas")
def list_my_recipes(
    response: Response,
    q: Optional[str] = Query(None, max_length=150, description="Medicamento o profesional"),
    estado: Optional[RecipeState] = None,
    params: PageParams = Depends(get_page_params),
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_role("cliente")),
):
    if user.id_cliente is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No se encontró tu perfil de cliente",
        )

    items, total = recipe_service.list_recipes(
        db, id_cliente=user.id_cliente, estado=estado, q=q, params=params
    )
    response.headers["Cache-Control"] = "no-store"
    return build_page(items, total, params)


def _enviar_archivo(receta) -> FileResponse:
    ruta = recipe_service.ruta_archivo(receta) if receta is not None else None
    if ruta is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Archivo no encontrado")
    media_type = receta.archivo_mime or "application/octet-stream"
    disposition = "attachment" if media_type == "application/pdf" else "inline"
    return FileResponse(
        ruta,
        media_type=media_type,
        headers={
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Content-Security-Policy": "sandbox",
            "Content-Disposition": disposition,
        },
    )


# El cliente sale del token. El estado nace siempre "pendiente"
@router.post(
    "/me",
    response_model=MyRecipeOut,
    status_code=status.HTTP_201_CREATED,
    summary="Subir receta (queda pendiente de revisión)",
)
@limiter.limit("10/minute")
def upload_my_recipe(
    request: Request,
    id_producto: int = Form(..., ge=1),
    cantidad: int = Form(1, ge=1, le=MAX_CANTIDAD),
    archivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_role("cliente")),
):
    if user.id_cliente is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No se encontró tu perfil de cliente",
        )
    contenido = archivo.file.read(settings.receta_max_mb * 1024 * 1024 + 1)
    try:
        receta = recipe_service.create_uploaded_recipe(
            db, user.id_cliente, id_producto, cantidad, contenido
        )
    except (recipe_service.InvalidRecipeError, recipe_service.RecipeLockedError) as exc:
        raise _http_error(exc) from None
    return recipe_service.get_recipe_out(db, receta.id_receta)


# Un cliente solo ve el archivo de sus recetas; de otro cliente responde 404
@router.get("/me/{id_receta}/archivo", summary="Descargar el archivo de mi receta")
def download_my_recipe_file(
    id_receta: int,
    db: Session = Depends(get_db),
    user: Usuario = Depends(require_role("cliente")),
):
    receta = recipe_service.get_recipe(db, id_receta)
    if receta is None or user.id_cliente is None or receta.id_cliente != user.id_cliente:
        raise _not_found()
    return _enviar_archivo(receta)


@router.get("/{id_receta}/archivo", summary="Descargar el archivo de una receta")
def download_recipe_file(
    id_receta: int,
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    receta = recipe_service.get_recipe(db, id_receta)
    if receta is None:
        raise _not_found()
    return _enviar_archivo(receta)


@router.post("/{id_receta}/aprobar", response_model=RecipeOut)
def approve_recipe(
    id_receta: int,
    data: Optional[RecipeApprove] = None,
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    receta = recipe_service.get_recipe(db, id_receta)
    if receta is None:
        raise _not_found()
    data = data or RecipeApprove()
    try:
        recipe_service.approve_recipe(
            db, receta, medico=data.medico, vigencia_hasta=data.vigencia_hasta
        )
    except (recipe_service.InvalidRecipeError, recipe_service.RecipeLockedError) as exc:
        raise _http_error(exc) from None
    return recipe_service.get_recipe_out(db, id_receta)


@router.post("/{id_receta}/rechazar", response_model=RecipeOut)
def reject_recipe(
    id_receta: int,
    data: RecipeReject,
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    receta = recipe_service.get_recipe(db, id_receta)
    if receta is None:
        raise _not_found()
    try:
        recipe_service.reject_recipe(db, receta, data.motivo)
    except (recipe_service.InvalidRecipeError, recipe_service.RecipeLockedError) as exc:
        raise _http_error(exc) from None
    return recipe_service.get_recipe_out(db, id_receta)


@router.get("/{id_receta}", response_model=RecipeOut)
def get_recipe(
    id_receta: int,
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    out = recipe_service.get_recipe_out(db, id_receta)
    if out is None:
        raise _not_found()
    return out


@router.put("/{id_receta}", response_model=RecipeOut)
def update_recipe(
    id_receta: int,
    data: RecipeUpdate,
    db: Session = Depends(get_db),
    _staff: Usuario = Depends(require_role("admin", "empleado")),
):
    receta = recipe_service.get_recipe(db, id_receta)
    if receta is None:
        raise _not_found()
    try:
        recipe_service.update_recipe(db, receta, data)
    except (recipe_service.InvalidRecipeError, recipe_service.RecipeLockedError) as exc:
        raise _http_error(exc) from None
    return recipe_service.get_recipe_out(db, id_receta)


@router.delete("/{id_receta}", status_code=status.HTTP_204_NO_CONTENT)
def delete_recipe(
    id_receta: int,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    receta = recipe_service.get_recipe(db, id_receta)
    if receta is None:
        raise _not_found()
    try:
        recipe_service.delete_recipe(db, receta)
    except recipe_service.RecipeLockedError as exc:
        raise _http_error(exc) from None
    return Response(status_code=status.HTTP_204_NO_CONTENT)
