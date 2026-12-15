from decimal import Decimal
from typing import List, Optional

from fastapi import APIRouter, Depends, File, HTTPException, Query, Request, Response, UploadFile, status
from fastapi.encoders import jsonable_encoder
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.core import cache
from app.db.session import get_db
from app.dependencies.auth_dependencies import bearer_scheme, get_current_user, require_role
from app.models.user_model import Usuario
from app.schemas.product_schema import (
    BranchStockOut,
    CategoryActionOut,
    CategoryRenameIn,
    ImageUploadOut,
    ProductAdminOut,
    ProductCreate,
    ProductOut,
    ProductSort,
    ProductUpdate,
)
from app.services import product_service
from app.utils.pagination import Page, PageParams, build_page, get_page_params

router = APIRouter()
categories_router = APIRouter()


def get_optional_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Optional[Usuario]:
    """Usuario si manda un token válido (header o cookie); None si es visitante. Nunca da error."""
    try:
        return get_current_user(request, credentials, db)
    except HTTPException:
        return None


def _out(schema, product, stock: int, branches: Optional[List[dict]] = None):
    out = schema.model_validate(product)
    out.stock_total = stock
    if branches is not None:
        out.stock_por_sucursal = [BranchStockOut(**b) for b in branches]
    return out


def _not_found():
    return HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Producto no encontrado")

#Cliente pagination, filtros y orden por precio
@router.get("", response_model=None)
def list_products(
    request: Request,
    q: Optional[str] = Query(None, max_length=100, description="Búsqueda por nombre"),
    categoria: Optional[str] = Query(None, max_length=100),
    precio_min: Optional[Decimal] = Query(None, ge=0),
    precio_max: Optional[Decimal] = Query(None, ge=0),
    requiere_receta: Optional[bool] = None,
    id_sucursal: Optional[int] = Query(None, ge=1, description="Stock de esta sucursal"),
    solo_con_stock: bool = Query(False, description="Ocultar productos agotados"),
    orden: ProductSort = ProductSort.nombre,
    params: PageParams = Depends(get_page_params),
    db: Session = Depends(get_db),
    user: Optional[Usuario] = Depends(get_optional_user),
):
    if precio_min is not None and precio_max is not None and precio_min > precio_max:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="precio_min no puede ser mayor que precio_max",
        )
    is_admin = user is not None and user.rol == "admin"
    use_cache = not is_admin
    # Solo parámetros validados y conocidos entran en la clave de caché
    cache_params = {
        "q": q,
        "categoria": categoria,
        "precio_min": str(precio_min) if precio_min is not None else None,
        "precio_max": str(precio_max) if precio_max is not None else None,
        "requiere_receta": requiere_receta,
        "id_sucursal": id_sucursal,
        "solo_con_stock": solo_con_stock,
        "orden": orden.value,
        "page": params.page,
        "page_size": params.page_size,
    }
    key = cache.make_key("products:list", (), cache_params)
    if use_cache:
        hit = cache.get_json(key)
        if hit is not None:
            return hit
    rows, total = product_service.list_products(
        db,
        q=q,
        categoria=categoria,
        precio_min=precio_min,
        precio_max=precio_max,
        requiere_receta=requiere_receta,
        orden=orden,
        params=params,
        id_sucursal=id_sucursal,
        solo_con_stock=solo_con_stock,
    )
    schema = ProductAdminOut if is_admin else ProductOut
    stock_map = product_service.get_stock_by_branch(
        db, [p.id_producto for p, _ in rows], id_sucursal=id_sucursal
    )
    items = [_out(schema, p, stock, stock_map.get(p.id_producto, [])) for p, stock in rows]
    page = build_page(items, total, params)
    if use_cache:
        cache.set_json(key, jsonable_encoder(page), ttl=60)
    return page


@router.post("/image", response_model=ImageUploadOut, status_code=status.HTTP_201_CREATED)
def upload_product_image(
    file: UploadFile = File(...),
    _admin: Usuario = Depends(require_role("admin")),
):
    try:
        url = product_service.save_product_image(
            file.file.read(product_service.MAX_IMAGE_BYTES + 1)
        )
    except product_service.InvalidImageError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return {"imagen_url": url}

#Client con stock total, si la consulta es de un admin, la respuesta incluye costo y estado
#y puede ver productos deshabilitados. response_model=None porque cambia según el rol
@router.get("/{id_producto}", response_model=None)
def get_product(
    id_producto: int,
    db: Session = Depends(get_db),
    user: Optional[Usuario] = Depends(get_optional_user),
):
    is_admin = user is not None and user.rol == "admin"
    cache_key = f"products:detail:{id_producto}"
    if not is_admin:
        hit = cache.get_json(cache_key)
        if hit is not None:
            return hit
    product = product_service.get_product(db, id_producto, only_active=not is_admin)
    if product is None:
        raise _not_found()
    stock = product_service.get_stock_total(db, id_producto)
    branches = product_service.get_stock_by_branch(db, [id_producto]).get(id_producto, [])
    out = _out(ProductAdminOut if is_admin else ProductOut, product, stock, branches)
    if not is_admin:
        cache.set_json(cache_key, jsonable_encoder(out), ttl=60)
    return out


@router.post("", response_model=ProductAdminOut, status_code=status.HTTP_201_CREATED)
def create_product(
    data: ProductCreate,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    try:
        product = product_service.create_product(db, data)
    except product_service.InvalidSupplierError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return _out(ProductAdminOut, product, 0)

@router.put("/{id_producto}", response_model=ProductAdminOut)
def update_product(
    id_producto: int,
    data: ProductUpdate,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    product = product_service.get_product(db, id_producto, only_active=False)
    if product is None:
        raise _not_found()
    try:
        product = product_service.update_product(db, product, data)
    except product_service.InvalidSupplierError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc))
    return _out(ProductAdminOut, product, product_service.get_stock_total(db, id_producto))

@router.delete("/{id_producto}", status_code=status.HTTP_204_NO_CONTENT)
def delete_product(
    id_producto: int,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    product = product_service.get_product(db, id_producto, only_active=False)
    if product is None:
        raise _not_found()
    product_service.delete_product(db, product)
    return Response(status_code=status.HTTP_204_NO_CONTENT)

@categories_router.get("", response_model=List[str])
def list_categories(db: Session = Depends(get_db)):
    return product_service.list_categories(db)


@categories_router.put("", response_model=CategoryActionOut)
def rename_category(
    data: CategoryRenameIn,
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    if data.anterior.lower() == data.nueva.lower() and data.anterior == data.nueva:
        return {"actualizados": 0, "categoria": data.nueva}
    actualizados = product_service.rename_category(db, data.anterior, data.nueva)
    return {"actualizados": actualizados, "categoria": data.nueva}


@categories_router.delete("", response_model=CategoryActionOut)
def delete_category(
    nombre: str = Query(..., min_length=1, max_length=100),
    db: Session = Depends(get_db),
    _admin: Usuario = Depends(require_role("admin")),
):
    actualizados = product_service.delete_category(db, nombre.strip())
    return {"actualizados": actualizados, "categoria": None}