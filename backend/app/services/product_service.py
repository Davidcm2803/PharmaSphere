import uuid
from pathlib import Path
from typing import List, Optional, Tuple

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.core import cache
from app.models.branch_model import Sucursal
from app.models.inventory_model import Inventario
from app.models.product_model import Producto
from app.models.supplier_model import Proveedor
from app.schemas.product_schema import ProductCreate, ProductSort, ProductUpdate
from app.utils.pagination import PageParams, paginate

#Campos que aceptan NULL: si el admin los manda como null se limpian. El resto se ignora
_NULLABLE = {"descripcion", "categoria", "imagen_url", "id_proveedor"}

MAX_IMAGE_BYTES = 5 * 1024 * 1024
_IMAGES_DIR = Path(__file__).resolve().parents[2] / "static" / "productos"


class InvalidSupplierError(Exception):
    pass


class InvalidImageError(Exception):
    pass


def _escape_like(text: str) -> str:
    return text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")

# Suma el stock de las sucursales activas por producto
def _stock_subquery(id_sucursal: Optional[int] = None):
    stmt = (
        select(
            Inventario.id_producto.label("id_producto"),
            func.sum(Inventario.cantidad).label("stock"),
        )
        .join(Sucursal, Sucursal.id_sucursal == Inventario.id_sucursal)
        .where(Sucursal.activo.is_(True))
    )
    if id_sucursal is not None:
        stmt = stmt.where(Inventario.id_sucursal == id_sucursal)
    return stmt.group_by(Inventario.id_producto).subquery()


_ORDER = {
    ProductSort.nombre: lambda: [func.lower(Producto.nombre)],
    ProductSort.precio_asc: lambda: [Producto.precio.asc()],
    ProductSort.precio_desc: lambda: [Producto.precio.desc()],
    ProductSort.recientes: lambda: [Producto.created_at.desc()],
}

#Lista cliente solo productos activos, Devuelve [(producto, stock_total)] y el total
def list_products(
    db: Session,
    *,
    q: Optional[str],
    categoria: Optional[str],
    precio_min,
    precio_max,
    requiere_receta: Optional[bool],
    orden: ProductSort,
    params: PageParams,
    id_sucursal: Optional[int] = None,
    solo_con_stock: bool = False,
) -> Tuple[List[Tuple[Producto, int]], int]:
    stock = _stock_subquery(id_sucursal)
    stock_total = func.coalesce(stock.c.stock, 0).label("stock_total")

    stmt = (
        select(Producto, stock_total)
        .outerjoin(stock, stock.c.id_producto == Producto.id_producto)
        .where(Producto.activo.is_(True))
    )
    if q and q.strip():
        stmt = stmt.where(
            Producto.nombre.ilike(f"%{_escape_like(q.strip())}%", escape="\\")
        )
    if categoria and categoria.strip():
        stmt = stmt.where(func.lower(Producto.categoria) == categoria.strip().lower())
    if precio_min is not None:
        stmt = stmt.where(Producto.precio >= precio_min)
    if precio_max is not None:
        stmt = stmt.where(Producto.precio <= precio_max)
    if requiere_receta is not None:
        stmt = stmt.where(Producto.requiere_receta.is_(requiere_receta))
    if solo_con_stock:
        stmt = stmt.where(func.coalesce(stock.c.stock, 0) > 0)

    stmt = stmt.order_by(*_ORDER[orden](), Producto.id_producto)
    rows, total = paginate(db, stmt, params)
    return [(p, int(s)) for p, s in rows], total


def get_product(db: Session, id_producto: int, *, only_active: bool = True) -> Optional[Producto]:
    product = db.get(Producto, id_producto)
    if product is None or (only_active and not product.activo):
        return None
    return product


def get_stock_total(db: Session, id_producto: int) -> int:
    total = db.scalar(
        select(func.coalesce(func.sum(Inventario.cantidad), 0))
        .join(Sucursal, Sucursal.id_sucursal == Inventario.id_sucursal)
        .where(Inventario.id_producto == id_producto, Sucursal.activo.is_(True))
    )
    return int(total or 0)


def get_stock_by_branch(
    db: Session,
    product_ids: List[int],
    *,
    id_sucursal: Optional[int] = None,
) -> dict[int, List[dict]]:
    if not product_ids:
        return {}
    stmt = (
        select(
            Inventario.id_producto,
            Sucursal.id_sucursal,
            Sucursal.nombre,
            Inventario.cantidad,
        )
        .join(Sucursal, Sucursal.id_sucursal == Inventario.id_sucursal)
        .where(
            Inventario.id_producto.in_(product_ids),
            Sucursal.activo.is_(True),
            Inventario.cantidad > 0,
        )
        .order_by(Sucursal.nombre)
    )
    if id_sucursal is not None:
        stmt = stmt.where(Inventario.id_sucursal == id_sucursal)
    mapa: dict[int, List[dict]] = {}
    for pid, sid, snombre, cant in db.execute(stmt).all():
        mapa.setdefault(int(pid), []).append(
            {"id_sucursal": int(sid), "sucursal_nombre": snombre, "cantidad": int(cant)}
        )
    return mapa


def _check_supplier(db: Session, id_proveedor: Optional[int]) -> None:
    if id_proveedor is None:
        return
    supplier = db.get(Proveedor, id_proveedor)
    if supplier is None or not supplier.activo:
        raise InvalidSupplierError("El proveedor indicado no existe o está deshabilitado")


def create_product(db: Session, data: ProductCreate) -> Producto:
    _check_supplier(db, data.id_proveedor)
    product = Producto(**data.model_dump())
    db.add(product)
    db.commit()
    cache.invalidate_catalog()
    db.refresh(product)
    return product


def update_product(db: Session, product: Producto, data: ProductUpdate) -> Producto:
    changes = data.model_dump(exclude_unset=True)
    if "id_proveedor" in changes:
        _check_supplier(db, changes["id_proveedor"])
    for field, value in changes.items():
        if value is None and field not in _NULLABLE:
            continue
        setattr(product, field, value)
    db.commit()
    cache.invalidate_catalog()
    db.refresh(product)
    return product


def delete_product(db: Session, product: Producto) -> None:
    product.activo = False
    db.commit()
    cache.invalidate_catalog()


@cache.cached("categories:all", ttl=600)
def list_categories(db: Session) -> List[str]:
    stmt = (
        select(Producto.categoria)
        .where(Producto.activo.is_(True), Producto.categoria.is_not(None), Producto.categoria != "")
        .distinct()
        .order_by(Producto.categoria)
    )
    return list(db.scalars(stmt))


def rename_category(db: Session, anterior: str, nueva: str) -> int:
    stmt = (
        update(Producto)
        .where(Producto.activo.is_(True), func.lower(Producto.categoria) == anterior.lower())
        .values(categoria=nueva)
    )
    res = db.execute(stmt)
    db.commit()
    cache.invalidate_catalog()
    return int(res.rowcount or 0)


def delete_category(db: Session, nombre: str) -> int:
    stmt = (
        update(Producto)
        .where(Producto.activo.is_(True), func.lower(Producto.categoria) == nombre.lower())
        .values(categoria=None)
    )
    res = db.execute(stmt)
    db.commit()
    cache.invalidate_catalog()
    return int(res.rowcount or 0)


def _detect_extension(content: bytes) -> Optional[str]:
    if content.startswith(b"\xff\xd8\xff"):
        return "jpg"
    if content.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if content[:4] == b"RIFF" and content[8:12] == b"WEBP":
        return "webp"
    return None


def save_product_image(content: bytes) -> str:
    if not content:
        raise InvalidImageError("El archivo está vacío")
    if len(content) > MAX_IMAGE_BYTES:
        raise InvalidImageError("La imagen no puede pesar más de 5 MB")
    ext = _detect_extension(content)
    if ext is None:
        raise InvalidImageError("Formato no válido: usa JPG, PNG o WEBP")
    name = f"{uuid.uuid4().hex}.{ext}"
    try:
        _IMAGES_DIR.mkdir(parents=True, exist_ok=True)
        (_IMAGES_DIR / name).write_bytes(content)
    except OSError:
        raise InvalidImageError(
            "El servidor no permite escritura local de imágenes; usa una URL pública de imagen."
        ) from None
    return f"/static/productos/{name}"