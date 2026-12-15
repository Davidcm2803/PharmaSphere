
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from fastapi.encoders import jsonable_encoder
from sqlalchemy.orm import Session

from app.core import cache
from app.db.session import get_db
from app.dependencies.auth_dependencies import get_current_user, require_role
from app.models.user_model import Usuario
from app.schemas.branch_schema import (
    BranchCreate,
    BranchOptionOut,
    BranchOut,
    BranchUpdate,
)
from app.services import branch_service

router = APIRouter()


def _not_found():
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Sucursal no encontrada",
    )


# Admin y empleado pueden listar sucursales
@router.get("", response_model=List[BranchOut])
def list_branches(
    q: Optional[str] = Query(None, max_length=100, description="Búsqueda por nombre"),
    activo: Optional[bool] = None,
    db: Session = Depends(get_db),
    _user: Usuario = Depends(require_role("admin", "empleado")),
):
    return branch_service.list_branches(db, q=q, activo=activo)


# Sucursales activas publicas para mostrar disponibilidad en tienda
@router.get("/public", response_model=List[BranchOptionOut])
def list_public_branches(db: Session = Depends(get_db)):
    hit = cache.get_json("branches:public")
    if hit is not None:
        return hit
    rows = branch_service.list_branches(db, q=None, activo=True)
    out = [BranchOptionOut.model_validate(b) for b in rows]
    cache.set_json("branches:public", jsonable_encoder(out), ttl=300)
    return out


# Sucursales activas disponibles para el checkout del cliente
# Debe declararse antes de /{id_sucursal}
@router.get("/options", response_model=List[BranchOptionOut])
def list_branch_options(
    db: Session = Depends(get_db),
    _user: Usuario = Depends(get_current_user),
):
    return branch_service.list_branches(
        db,
        q=None,
        activo=True,
    )


# Obtener una sucursal por identificador
@router.get("/{id_sucursal}", response_model=BranchOut)
def get_branch(
    id_sucursal: int,
    db: Session = Depends(get_db),
    _user: Usuario = Depends(require_role("admin", "empleado")),
):
    branch = branch_service.get_branch(db, id_sucursal)

    if branch is None:
        raise _not_found()

    return branch


# Crear una sucursal
@router.post(
    "",
    response_model=BranchOut,
    status_code=status.HTTP_201_CREATED,
)
def create_branch(
    data: BranchCreate,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    res = branch_service.create_branch(db, data)
    cache.delete("branches:public")
    return res


# Actualizar una sucursal
@router.put("/{id_sucursal}", response_model=BranchOut)
def update_branch(
    id_sucursal: int,
    data: BranchUpdate,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    branch = branch_service.get_branch(db, id_sucursal)

    if branch is None:
        raise _not_found()

    res = branch_service.update_branch(db, branch, data)
    cache.delete("branches:public")
    return res


# Eliminar una sucursal
@router.delete("/{id_sucursal}", status_code=status.HTTP_204_NO_CONTENT)
def delete_branch(
    id_sucursal: int,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    branch = branch_service.get_branch(db, id_sucursal)

    if branch is None:
        raise _not_found()

    branch_service.delete_branch(db, branch)
    cache.delete("branches:public")

    return Response(status_code=status.HTTP_204_NO_CONTENT)
