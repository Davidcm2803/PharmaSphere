import uuid
from datetime import date, timedelta
from pathlib import Path
from typing import List, Optional, Tuple

from sqlalchemy import and_, or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.customer_model import Cliente
from app.models.product_model import Producto
from app.models.recipe_model import Receta
from app.schemas.recipe_schema import RecipeCreate, RecipeState, RecipeUpdate
from app.utils.pagination import PageParams, paginate

# Campos que aceptan NULL: si se mandan como null se limpian. El resto se ignora
_NULLABLE = {"medico", "vigencia_hasta", "archivo_url"}


class InvalidRecipeError(Exception):
    """Datos de la receta no válidos (cliente/producto inexistente, fechas incoherentes).
    La ruta la responde con 400."""


class RecipeLockedError(Exception):
    """La receta ya fue usada en una venta y no se puede modificar ni eliminar.
    La ruta la responde con 409."""


class RecetaInvalidaError(Exception):
    """El cliente no tiene una receta válida para el producto que quiere comprar."""


# Nombres alternativos que usa el otro código: son las mismas excepciones
RecipeError = InvalidRecipeError
RecipeConflictError = RecipeLockedError


def _hoy(hoy: Optional[date]) -> date:
    return hoy or date.today()


def _estado_efectivo(receta: Receta, hoy: date) -> str:
    """Una receta 'vigente' con la vigencia pasada cuenta como 'vencida' (sin tocar la BD)."""
    if receta.estado == "vigente" and receta.vigencia_hasta is not None and receta.vigencia_hasta < hoy:
        return "vencida"
    return receta.estado


def effective_state(receta: Receta, hoy: Optional[date] = None) -> str:
    return _estado_efectivo(receta, _hoy(hoy))


# Condiciones SQL equivalentes a _estado_efectivo
def _cond_vigente(hoy: date):
    return and_(
        Receta.estado == "vigente",
        or_(Receta.vigencia_hasta.is_(None), Receta.vigencia_hasta >= hoy),
    )


def _cond_vencida(hoy: date):
    return or_(
        Receta.estado == "vencida",
        and_(Receta.estado == "vigente", Receta.vigencia_hasta < hoy),
    )


def to_out(
    receta: Receta,
    cliente_nombre: str,
    producto_nombre: str,
    hoy: Optional[date] = None,
    cliente_cedula: Optional[str] = None,
) -> dict:
    return {
        "id_receta": receta.id_receta,
        "id_cliente": receta.id_cliente,
        "cliente_nombre": cliente_nombre,
        "cliente_cedula": cliente_cedula,
        "id_producto": receta.id_producto,
        "producto_nombre": producto_nombre,
        "cantidad": receta.cantidad,
        "cantidad_usada": receta.cantidad_usada,
        "cantidad_disponible": max(0, receta.cantidad - receta.cantidad_usada),
        "medico": receta.medico,
        "fecha": receta.fecha,
        "vigencia_hasta": receta.vigencia_hasta,
        "estado": _estado_efectivo(receta, _hoy(hoy)),
        "archivo_url": receta.archivo_url,
        "id_venta": receta.id_venta,
        "tiene_archivo": bool(receta.archivo_privado),
        "motivo_rechazo": receta.motivo_rechazo,
    }


def _base_stmt():
    # Columnas: Receta, Cliente.nombre, Cliente.cedula, Producto.nombre
    return (
        select(Receta, Cliente.nombre, Cliente.cedula, Producto.nombre)
        .join(Cliente, Cliente.id_cliente == Receta.id_cliente)
        .join(Producto, Producto.id_producto == Receta.id_producto)
    )


def list_recipes(
    db: Session,
    *,
    id_cliente: Optional[int] = None,
    cedula: Optional[str] = None,
    id_producto: Optional[int] = None,
    estado: Optional[RecipeState] = None,
    q: Optional[str] = None,
    solo_vigentes: bool = False,
    params: PageParams,
    hoy: Optional[date] = None,
) -> Tuple[List[dict], int]:
    hoy = _hoy(hoy)
    stmt = _base_stmt()
    if id_cliente is not None:
        stmt = stmt.where(Receta.id_cliente == id_cliente)
    if cedula and cedula.strip():
        stmt = stmt.where(Cliente.cedula == cedula.strip())
    if id_producto is not None:
        stmt = stmt.where(Receta.id_producto == id_producto)
    if q and (termino := q.strip()):
        stmt = stmt.where(
            or_(
                Producto.nombre.icontains(termino, autoescape=True),
                Receta.medico.icontains(termino, autoescape=True),
            )
        )
    if solo_vigentes:
        stmt = stmt.where(_cond_vigente(hoy))
    elif estado == RecipeState.vigente:
        stmt = stmt.where(_cond_vigente(hoy))
    elif estado == RecipeState.vencida:
        stmt = stmt.where(_cond_vencida(hoy))
    elif estado is not None:
        stmt = stmt.where(Receta.estado == estado.value)

    stmt = stmt.order_by(Receta.fecha.desc(), Receta.id_receta.desc())
    rows, total = paginate(db, stmt, params)
    items = [to_out(r, nombre_c, nombre_p, hoy, cliente_cedula=ced) for r, nombre_c, ced, nombre_p in rows]
    return items, total


def get_recipe(db: Session, id_receta: int) -> Optional[Receta]:
    return db.get(Receta, id_receta)


def get_recipe_out(db: Session, id_receta: int, hoy: Optional[date] = None) -> Optional[dict]:
    row = db.execute(_base_stmt().where(Receta.id_receta == id_receta)).first()
    if row is None:
        return None
    return to_out(row[0], row[1], row[3], hoy, cliente_cedula=row[2])


def _check_dates(fecha: date, vigencia_hasta: Optional[date]) -> None:
    if vigencia_hasta is not None and vigencia_hasta < fecha:
        raise InvalidRecipeError("La vigencia no puede ser anterior a la fecha de la receta")


def create_recipe(db: Session, data: RecipeCreate) -> Receta:
    if db.get(Cliente, data.id_cliente) is None:
        raise InvalidRecipeError("El cliente indicado no existe")

    producto = db.get(Producto, data.id_producto)
    if producto is None or not producto.activo:
        raise InvalidRecipeError("El producto indicado no existe o está deshabilitado")
    if not producto.requiere_receta:
        raise InvalidRecipeError(f"{producto.nombre} no requiere receta")

    fecha = data.fecha or date.today()
    _check_dates(fecha, data.vigencia_hasta)

    receta = Receta(
        id_cliente=data.id_cliente,
        id_producto=data.id_producto,
        cantidad=data.cantidad,
        medico=data.medico,
        fecha=fecha,
        vigencia_hasta=data.vigencia_hasta,
        archivo_url=data.archivo_url,
        estado="vigente",
    )
    db.add(receta)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise InvalidRecipeError("No se pudo guardar la receta, revisa los datos") from None
    db.refresh(receta)
    return receta


def update_recipe(db: Session, receta: Receta, data: RecipeUpdate) -> Receta:
    # Bloquea la fila: si una venta la está usando justo ahora, espera y verá "usada"
    db.refresh(receta, with_for_update=True)
    if receta.estado == "usada":
        db.rollback()
        raise RecipeLockedError("La receta ya fue usada en una venta y no se puede modificar")

    changes = {
        field: value
        for field, value in data.model_dump(exclude_unset=True).items()
        if not (value is None and field not in _NULLABLE)
    }
    if changes.get("cantidad", receta.cantidad) < receta.cantidad_usada:
        db.rollback()
        raise InvalidRecipeError(
            f"La receta ya tiene {receta.cantidad_usada} unidad(es) compradas: "
            "la cantidad no puede ser menor"
        )
    _check_dates(
        changes.get("fecha", receta.fecha),
        changes["vigencia_hasta"] if "vigencia_hasta" in changes else receta.vigencia_hasta,
    )
    for field, value in changes.items():
        setattr(receta, field, value)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise InvalidRecipeError("No se pudo guardar la receta, revisa los datos") from None
    db.refresh(receta)
    return receta


def delete_recipe(db: Session, receta: Receta) -> None:
    if receta.estado == "usada" or receta.id_venta is not None:
        raise RecipeLockedError("La receta ya fue usada en una venta y no se puede eliminar")
    archivo = receta.archivo_privado
    db.delete(receta)
    db.commit()
    _borrar_archivo(archivo)


# ---------------------------------------------------------------------------
# Validación para ventas.
# El servicio de ventas (issue #12) debe llamar a estas funciones DENTRO de la
# transacción de la venta:
#   receta = validar_receta_para_item(db, id_cliente, producto, cantidad)
#   ... crear la venta ...
#   if receta is not None: marcar_receta_usada(db, receta, venta.id_venta)
#   db.commit()   # un solo commit para toda la venta
# ---------------------------------------------------------------------------
def validar_receta_vigente(
    db: Session,
    id_cliente: Optional[int],
    id_producto: int,
    cantidad: int,
    *,
    hoy: Optional[date] = None,
    bloquear: bool = False,
) -> Receta:
    """Devuelve la receta vigente que cubre la compra o lanza RecetaInvalidaError.

    Una receta sirve si es del cliente, es del producto, está 'vigente', no ha
    vencido y su cantidad autorizada alcanza para lo que se quiere comprar.
    Si hay varias, se usa la que vence primero.
    `bloquear=True` hace SELECT ... FOR UPDATE para que dos ventas simultáneas
    no usen la misma receta.
    """
    if id_cliente is None:
        raise RecetaInvalidaError("Este producto requiere receta: la venta debe tener un cliente registrado")
    if cantidad < 1:
        raise RecetaInvalidaError("La cantidad debe ser mayor que cero")

    hoy = _hoy(hoy)
    stmt = (
        select(Receta)
        .where(
            Receta.id_cliente == id_cliente,
            Receta.id_producto == id_producto,
            Receta.cantidad - Receta.cantidad_usada >= cantidad,
            _cond_vigente(hoy),
        )
        # Las que no tienen fecha de vencimiento quedan al final
        .order_by(Receta.vigencia_hasta.is_(None), Receta.vigencia_hasta, Receta.id_receta)
        .limit(1)
    )
    if bloquear:
        stmt = stmt.with_for_update()

    receta = db.scalars(stmt).first()
    if receta is None:
        raise RecetaInvalidaError(
            "El cliente no tiene una receta vigente que cubra este producto y cantidad"
        )
    return receta


def validar_receta_para_item(
    db: Session,
    id_cliente: Optional[int],
    producto: Producto,
    cantidad: int,
    *,
    hoy: Optional[date] = None,
    bloquear: bool = False,
) -> Optional[Receta]:
    """Si el producto no pide receta devuelve None; si la pide, la valida."""
    if not producto.requiere_receta:
        return None
    try:
        return validar_receta_vigente(
            db, id_cliente, producto.id_producto, cantidad, hoy=hoy, bloquear=bloquear
        )
    except RecetaInvalidaError as exc:
        raise RecetaInvalidaError(f"{producto.nombre}: {exc}") from exc


def marcar_receta_usada(
    db: Session, receta: Receta, id_venta: int, cantidad: Optional[int] = None
) -> None:
    """Descuenta unidades de la receta (todas las que quedan si no se indica `cantidad`).
    Queda "usada" solo cuando se gastan todas. NO hace commit: lo hace el servicio de ventas."""
    receta.cantidad_usada += cantidad if cantidad is not None else receta.cantidad - receta.cantidad_usada
    receta.id_venta = id_venta
    if receta.cantidad_usada >= receta.cantidad:
        receta.estado = "usada"

# ---------------------------------------------------------------------------
# Subida y revisión: el cliente sube foto/PDF (queda "pendiente"), el personal
# la aprueba ("vigente") o la rechaza con motivo ("rechazada").
# ---------------------------------------------------------------------------
_RECETAS_DIR = Path(__file__).resolve().parents[2] / settings.recetas_dir
VIGENCIA_DIAS = 30
# El tipo se decide por los primeros bytes, nunca por el nombre ni el content-type
_FIRMAS = (
    (b"\xff\xd8\xff", ".jpg", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", ".png", "image/png"),
    (b"%PDF-", ".pdf", "application/pdf"),
)


class ArchivoInvalidoError(InvalidRecipeError):
    # Archivo vacío, muy grande o de formato no permitido (la ruta responde 400)
    pass


def validar_archivo(contenido: bytes) -> Tuple[str, str]:
    if not contenido:
        raise ArchivoInvalidoError("El archivo está vacío")
    if len(contenido) > settings.receta_max_mb * 1024 * 1024:
        raise ArchivoInvalidoError(f"El archivo supera el máximo de {settings.receta_max_mb} MB")
    for firma, ext, mime in _FIRMAS:
        if contenido.startswith(firma):
            return ext, mime
    raise ArchivoInvalidoError("Formato no permitido: solo JPG, PNG o PDF")


def _guardar_archivo(contenido: bytes, ext: str) -> str:
    _RECETAS_DIR.mkdir(parents=True, exist_ok=True)
    nombre = f"{uuid.uuid4().hex}{ext}"
    (_RECETAS_DIR / nombre).write_bytes(contenido)
    return nombre


def _borrar_archivo(nombre: Optional[str]) -> None:
    if nombre:
        (_RECETAS_DIR / Path(nombre).name).unlink(missing_ok=True)


def ruta_archivo(receta: Receta) -> Optional[Path]:
    if not receta.archivo_privado:
        return None
    ruta = _RECETAS_DIR / Path(receta.archivo_privado).name
    return ruta if ruta.is_file() else None


def create_uploaded_recipe(
    db: Session, id_cliente: int, id_producto: int, cantidad: int, contenido: bytes
) -> Receta:
    ext, mime = validar_archivo(contenido)

    producto = db.get(Producto, id_producto)
    if producto is None or not producto.activo:
        raise InvalidRecipeError("El producto indicado no existe o está deshabilitado")
    if not producto.requiere_receta:
        raise InvalidRecipeError(f"{producto.nombre} no requiere receta")

    pendiente = db.scalars(
        select(Receta.id_receta)
        .where(
            Receta.id_cliente == id_cliente,
            Receta.id_producto == id_producto,
            Receta.estado == "pendiente",
        )
        .limit(1)
    ).first()
    if pendiente is not None:
        raise RecipeLockedError("Ya tienes una receta pendiente de revisión para este producto")

    nombre = _guardar_archivo(contenido, ext)
    receta = Receta(
        id_cliente=id_cliente,
        id_producto=id_producto,
        cantidad=cantidad,
        estado="pendiente",
        archivo_privado=nombre,
        archivo_mime=mime,
    )
    db.add(receta)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        _borrar_archivo(nombre)
        raise InvalidRecipeError("No se pudo guardar la receta, revisa los datos") from None
    except Exception:
        db.rollback()
        _borrar_archivo(nombre)
        raise
    db.refresh(receta)
    return receta


def approve_recipe(
    db: Session, receta: Receta, *, medico: Optional[str] = None, vigencia_hasta: Optional[date] = None
) -> Receta:
    # Bloquea la fila: dos revisiones simultáneas no pueden pisarse
    db.refresh(receta, with_for_update=True)
    if receta.estado != "pendiente":
        db.rollback()
        raise RecipeLockedError("Solo se pueden aprobar recetas pendientes")
    hoy = date.today()
    vigencia = vigencia_hasta or (hoy + timedelta(days=VIGENCIA_DIAS))
    if vigencia < hoy:
        db.rollback()
        raise InvalidRecipeError("La vigencia no puede estar en el pasado")
    receta.estado = "vigente"
    receta.vigencia_hasta = vigencia
    receta.motivo_rechazo = None
    if medico:
        receta.medico = medico
    db.commit()
    db.refresh(receta)
    return receta


def reject_recipe(db: Session, receta: Receta, motivo: str) -> Receta:
    db.refresh(receta, with_for_update=True)
    if receta.estado != "pendiente":
        db.rollback()
        raise RecipeLockedError("Solo se pueden rechazar recetas pendientes")
    receta.estado = "rechazada"
    receta.motivo_rechazo = motivo
    db.commit()
    db.refresh(receta)
    return receta
