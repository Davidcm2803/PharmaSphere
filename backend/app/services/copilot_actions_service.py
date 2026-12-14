import hashlib
import uuid
from datetime import date, datetime, timedelta, timezone
from decimal import Decimal, InvalidOperation
from typing import Optional

import jwt
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy import select, text
from sqlalchemy.orm import Session

from app.core import cache
from app.core.config import settings
from app.models.movement_model import MovimientoInventario
from app.models.user_model import Usuario
from app.schemas.inventory_schema import StockAdjustIn, StockTransferIn
from app.schemas.product_schema import ProductCreate, ProductUpdate
from app.services import inventory_service, product_service

# Propósitos de tokens de acción: nunca sirven como tokens de login (no llevan sub ni rol)
PROPOSITO = "copilot_ingreso_stock"  # mantenido por compatibilidad con tests existentes
PROPOSITO_AJUSTE = "copilot_ajuste_stock"
PROPOSITO_TRANSFERENCIA = "copilot_transferencia_stock"
PROPOSITO_CREAR_PRODUCTO = "copilot_crear_producto"
PROPOSITO_EDITAR_PRODUCTO = "copilot_editar_producto"
PROPOSITO_ELIMINAR_PRODUCTO = "copilot_eliminar_producto"

_PROPOSITOS_VALIDOS = {
    PROPOSITO,
    PROPOSITO_AJUSTE,
    PROPOSITO_TRANSFERENCIA,
    PROPOSITO_CREAR_PRODUCTO,
    PROPOSITO_EDITAR_PRODUCTO,
    PROPOSITO_ELIMINAR_PRODUCTO,
}

_PROPOSITOS_SOLO_ADMIN = {
    PROPOSITO_CREAR_PRODUCTO,
    PROPOSITO_EDITAR_PRODUCTO,
    PROPOSITO_ELIMINAR_PRODUCTO,
}


class AccionInvalidaError(Exception):
    pass


class AccionYaEjecutadaError(AccionInvalidaError):
    pass


def _firmar(proposito: str, id_usuario: int, campos: dict) -> str:
    ahora = datetime.now(timezone.utc)
    payload = {
        "proposito": proposito,
        "uid": id_usuario,
        **campos,
        "jti": uuid.uuid4().hex[:12],
        "iat": ahora,
        "exp": ahora + timedelta(seconds=settings.copilot_accion_ttl_seg),
    }
    return jwt.encode(payload, settings.secret_key, algorithm=settings.algorithm)


def crear_token_ingreso(
    *,
    id_usuario: int,
    id_producto: int,
    producto: str,
    id_sucursal: int,
    sucursal: str,
    cantidad: int,
    numero_lote: str,
    fecha_vencimiento: date,
) -> str:
    return _firmar(
        PROPOSITO,
        id_usuario,
        {
            "id_producto": id_producto,
            "producto": producto,
            "id_sucursal": id_sucursal,
            "sucursal": sucursal,
            "cantidad": cantidad,
            "numero_lote": numero_lote,
            "fecha_vencimiento": fecha_vencimiento.isoformat(),
        },
    )


def crear_token_ajuste(
    *,
    id_usuario: int,
    id_producto: int,
    producto: str,
    id_sucursal: int,
    sucursal: str,
    cantidad: int,
    motivo: Optional[str],
    stock_minimo: Optional[int] = None,
) -> str:
    return _firmar(
        PROPOSITO_AJUSTE,
        id_usuario,
        {
            "id_producto": id_producto,
            "producto": producto,
            "id_sucursal": id_sucursal,
            "sucursal": sucursal,
            "cantidad": cantidad,
            "motivo": motivo,
            "stock_minimo": stock_minimo,
        },
    )


def crear_token_transferencia(
    *,
    id_usuario: int,
    id_producto: int,
    producto: str,
    id_origen: int,
    origen: str,
    id_destino: int,
    destino: str,
    cantidad: int,
    motivo: Optional[str] = None,
) -> str:
    return _firmar(
        PROPOSITO_TRANSFERENCIA,
        id_usuario,
        {
            "id_producto": id_producto,
            "producto": producto,
            "id_origen": id_origen,
            "origen": origen,
            "id_destino": id_destino,
            "destino": destino,
            "cantidad": cantidad,
            "motivo": motivo,
        },
    )


def crear_token_crear_producto(
    *,
    id_usuario: int,
    nombre: str,
    precio: Decimal,
    costo: Decimal = Decimal("0"),
    categoria: Optional[str] = None,
    descripcion: Optional[str] = None,
    requiere_receta: bool = False,
    id_proveedor: Optional[int] = None,
) -> str:
    return _firmar(
        PROPOSITO_CREAR_PRODUCTO,
        id_usuario,
        {
            "nombre": nombre,
            "precio": str(precio),
            "costo": str(costo),
            "categoria": categoria,
            "descripcion": descripcion,
            "requiere_receta": bool(requiere_receta),
            "id_proveedor": id_proveedor,
        },
    )


def crear_token_editar_producto(
    *,
    id_usuario: int,
    id_producto: int,
    producto: str,
    cambios: dict,
) -> str:
    serializados = {
        k: (str(v) if isinstance(v, Decimal) else v) for k, v in cambios.items()
    }
    return _firmar(
        PROPOSITO_EDITAR_PRODUCTO,
        id_usuario,
        {
            "id_producto": id_producto,
            "producto": producto,
            "cambios": serializados,
        },
    )


def crear_token_eliminar_producto(
    *,
    id_usuario: int,
    id_producto: int,
    producto: str,
) -> str:
    return _firmar(
        PROPOSITO_ELIMINAR_PRODUCTO,
        id_usuario,
        {
            "id_producto": id_producto,
            "producto": producto,
        },
    )


def _decodificar_base(token: str, usuario: Usuario) -> dict:
    try:
        datos = jwt.decode(
            token,
            settings.secret_key,
            algorithms=[settings.algorithm],
            options={"require": ["exp"]},
        )
    except jwt.ExpiredSignatureError as exc:
        raise AccionInvalidaError(
            "La confirmación expiró, pídele de nuevo la acción a Javier"
        ) from exc
    except jwt.InvalidTokenError as exc:
        raise AccionInvalidaError("La confirmación no es válida") from exc

    proposito = datos.get("proposito")
    if proposito not in _PROPOSITOS_VALIDOS or datos.get("uid") != usuario.id_usuario:
        raise AccionInvalidaError("La confirmación no es válida")
    if proposito in _PROPOSITOS_SOLO_ADMIN and usuario.rol != "admin":
        raise AccionInvalidaError("Esta acción solo puede confirmarla un administrador")
    if not datos.get("jti"):
        raise AccionInvalidaError("La confirmación no es válida")
    datos["jti"] = str(datos["jti"])
    return datos


# primer mensaje legible de un error de validacion de pydantic
def _mensaje_validacion(exc: ValidationError) -> str:
    errores = exc.errors()
    if not errores:
        return "Los datos de la confirmación no son válidos"
    msg = str(errores[0].get("msg", "")).removeprefix("Value error, ")
    return msg or "Los datos de la confirmación no son válidos"


def _jti_lock_id(jti: str) -> int:
    digest = hashlib.sha256(f"copilot:jti:{jti}".encode()).digest()
    return int.from_bytes(digest[:8], "big", signed=True)


def _reclamar_jti(db: Session, jti: str, *, verificar_kardex: bool = False) -> Optional[bool]:
    claim_key = f"copilot:jti:{jti}"
    claimed = cache.claim_once(claim_key, ttl=settings.copilot_accion_ttl_seg + 60)
    if claimed is False:
        raise AccionYaEjecutadaError("Esta acción ya fue confirmada antes")

    bind = db.get_bind()
    if bind is not None and bind.dialect.name == "postgresql":
        db.execute(text("SELECT pg_advisory_xact_lock(:k)"), {"k": _jti_lock_id(jti)})

    if verificar_kardex:
        marca = f"[{jti}]"
        ya_aplicado = db.scalar(
            select(MovimientoInventario.id_movimiento)
            .where(MovimientoInventario.motivo.like(f"%{marca}"))
            .limit(1)
        )
        if ya_aplicado is not None:
            raise AccionYaEjecutadaError("Esta acción ya fue confirmada antes")
    return claimed


def _ejecutar_ingreso(db: Session, datos: dict, usuario: Usuario) -> dict:
    try:
        id_producto = int(datos["id_producto"])
        id_sucursal = int(datos["id_sucursal"])
        cantidad = int(datos["cantidad"])
        numero_lote = str(datos["numero_lote"]).strip()
        fecha_vencimiento = date.fromisoformat(str(datos["fecha_vencimiento"]))
    except (KeyError, TypeError, ValueError) as exc:
        raise AccionInvalidaError("La confirmación no es válida") from exc

    if not 1 <= cantidad <= settings.copilot_max_ingreso:
        raise AccionInvalidaError("La cantidad de la confirmación no es válida")
    if not numero_lote or len(numero_lote) > 100:
        raise AccionInvalidaError("El número de lote de la confirmación no es válido")
    if fecha_vencimiento <= date.today():
        raise AccionInvalidaError("La fecha de vencimiento del lote ya no es válida")

    marca = f"[{datos['jti']}]"
    try:
        entrada = StockAdjustIn(
            id_producto=id_producto,
            id_sucursal=id_sucursal,
            cantidad=cantidad,
            numero_lote=numero_lote,
            fecha_vencimiento=fecha_vencimiento,
            motivo=f"Ingreso por Copilot {marca}",
        )
    except ValidationError as exc:
        raise AccionInvalidaError(_mensaje_validacion(exc)) from exc

    resultado = inventory_service.adjust_stock(db, entrada, usuario.id_usuario)
    return {
        "tipo": "ingreso_stock",
        "mensaje": (
            f"Listo: se agregaron {cantidad} unidades de {resultado['producto_nombre']} "
            f"en {resultado['sucursal_nombre']} (lote {numero_lote}). "
            f"Stock actual: {resultado['cantidad']}."
        ),
        "producto": resultado["producto_nombre"],
        "sucursal": resultado["sucursal_nombre"],
        "cantidad": cantidad,
        "stock_nuevo": resultado["cantidad"],
    }


def _ejecutar_ajuste(db: Session, datos: dict, usuario: Usuario) -> dict:
    try:
        id_producto = int(datos["id_producto"])
        id_sucursal = int(datos["id_sucursal"])
        cantidad = int(datos["cantidad"])
        stock_minimo = (
            int(datos["stock_minimo"]) if datos.get("stock_minimo") is not None else None
        )
    except (KeyError, TypeError, ValueError) as exc:
        raise AccionInvalidaError("La confirmación no es válida") from exc

    if cantidad > 0 or cantidad < -settings.copilot_max_ingreso:
        raise AccionInvalidaError("La cantidad del ajuste no es válida")

    marca = f"[{datos['jti']}]"
    motivo_base = str(datos.get("motivo") or "Ajuste por Copilot").strip()
    motivo = f"{motivo_base} {marca}"[:255] if cantidad != 0 else None

    try:
        entrada = StockAdjustIn(
            id_producto=id_producto,
            id_sucursal=id_sucursal,
            cantidad=cantidad,
            motivo=motivo,
            stock_minimo=stock_minimo,
        )
    except ValidationError as exc:
        raise AccionInvalidaError(_mensaje_validacion(exc)) from exc

    try:
        resultado = inventory_service.adjust_stock(db, entrada, usuario.id_usuario)
    except HTTPException as exc:
        raise AccionInvalidaError(str(exc.detail)) from exc

    partes = []
    if cantidad < 0:
        partes.append(f"se retiraron {abs(cantidad)} unidades")
    if stock_minimo is not None:
        partes.append(f"stock mínimo actualizado a {stock_minimo}")
    detalle = " y ".join(partes) or "ajuste aplicado"
    return {
        "tipo": "ajuste_stock",
        "mensaje": (
            f"Listo: {detalle} de {resultado['producto_nombre']} "
            f"en {resultado['sucursal_nombre']}. Stock actual: {resultado['cantidad']}."
        ),
        "producto": resultado["producto_nombre"],
        "sucursal": resultado["sucursal_nombre"],
        "cantidad": cantidad,
        "stock_nuevo": resultado["cantidad"],
    }


def _ejecutar_transferencia(db: Session, datos: dict, usuario: Usuario) -> dict:
    try:
        id_producto = int(datos["id_producto"])
        id_origen = int(datos["id_origen"])
        id_destino = int(datos["id_destino"])
        cantidad = int(datos["cantidad"])
    except (KeyError, TypeError, ValueError) as exc:
        raise AccionInvalidaError("La confirmación no es válida") from exc

    marca = f"[{datos['jti']}]"
    motivo_base = str(datos.get("motivo") or "Transferencia por Copilot").strip()
    try:
        entrada = StockTransferIn(
            id_producto=id_producto,
            id_origen=id_origen,
            id_destino=id_destino,
            cantidad=cantidad,
            motivo=f"{motivo_base} {marca}"[:200],
        )
    except ValidationError as exc:
        raise AccionInvalidaError(_mensaje_validacion(exc)) from exc

    try:
        resultado = inventory_service.transfer_stock(db, entrada, usuario.id_usuario)
    except HTTPException as exc:
        raise AccionInvalidaError(str(exc.detail)) from exc

    return {
        "tipo": "transferencia_stock",
        "mensaje": (
            f"Listo: se transfirieron {cantidad} unidades de {resultado['producto_nombre']} "
            f"de {datos.get('origen', 'origen')} (queda {resultado['stock_origen']}) "
            f"a {datos.get('destino', 'destino')} (queda {resultado['stock_destino']})."
        ),
        "producto": resultado["producto_nombre"],
        "sucursal": str(datos.get("destino") or ""),
        "cantidad": cantidad,
        "stock_nuevo": resultado["stock_destino"],
    }


def _ejecutar_crear_producto(db: Session, datos: dict, usuario: Usuario) -> dict:
    try:
        entrada = ProductCreate(
            nombre=str(datos["nombre"]),
            precio=Decimal(str(datos["precio"])),
            costo=Decimal(str(datos.get("costo", "0"))),
            categoria=datos.get("categoria"),
            descripcion=datos.get("descripcion"),
            requiere_receta=bool(datos.get("requiere_receta", False)),
            id_proveedor=datos.get("id_proveedor"),
        )
    except (KeyError, InvalidOperation, ValidationError) as exc:
        msg = _mensaje_validacion(exc) if isinstance(exc, ValidationError) else "Los datos del producto no son válidos"
        raise AccionInvalidaError(msg) from exc

    try:
        producto = product_service.create_product(db, entrada)
    except product_service.InvalidSupplierError as exc:
        raise AccionInvalidaError(str(exc)) from exc

    return {
        "tipo": "crear_producto",
        "mensaje": (
            f"Listo: se creó el producto {producto.nombre} "
            f"(ID {producto.id_producto}, precio ₡{float(producto.precio):,.2f})."
        ),
        "producto": producto.nombre,
    }


def _ejecutar_editar_producto(db: Session, datos: dict, usuario: Usuario) -> dict:
    try:
        id_producto = int(datos["id_producto"])
        cambios = dict(datos.get("cambios") or {})
    except (KeyError, TypeError, ValueError) as exc:
        raise AccionInvalidaError("La confirmación no es válida") from exc

    if not cambios:
        raise AccionInvalidaError("No hay cambios por aplicar al producto")

    producto = product_service.get_product(db, id_producto, only_active=False)
    if producto is None:
        raise AccionInvalidaError("El producto ya no existe")

    try:
        for campo in ("precio", "costo"):
            if campo in cambios and cambios[campo] is not None:
                cambios[campo] = Decimal(str(cambios[campo]))
        entrada = ProductUpdate(**cambios)
    except (InvalidOperation, ValidationError) as exc:
        msg = _mensaje_validacion(exc) if isinstance(exc, ValidationError) else "Los cambios del producto no son válidos"
        raise AccionInvalidaError(msg) from exc

    try:
        actualizado = product_service.update_product(db, producto, entrada)
    except product_service.InvalidSupplierError as exc:
        raise AccionInvalidaError(str(exc)) from exc

    return {
        "tipo": "editar_producto",
        "mensaje": f"Listo: se actualizó el producto {actualizado.nombre}.",
        "producto": actualizado.nombre,
    }


def _ejecutar_eliminar_producto(db: Session, datos: dict, usuario: Usuario) -> dict:
    try:
        id_producto = int(datos["id_producto"])
    except (KeyError, TypeError, ValueError) as exc:
        raise AccionInvalidaError("La confirmación no es válida") from exc

    producto = product_service.get_product(db, id_producto, only_active=False)
    if producto is None:
        raise AccionInvalidaError("El producto ya no existe")
    if not producto.activo:
        raise AccionYaEjecutadaError("Este producto ya estaba deshabilitado")

    nombre = producto.nombre
    product_service.delete_product(db, producto)
    return {
        "tipo": "eliminar_producto",
        "mensaje": f"Listo: el producto {nombre} quedó deshabilitado del catálogo.",
        "producto": nombre,
    }


_EJECUTORES = {
    PROPOSITO: (_ejecutar_ingreso, True),
    PROPOSITO_AJUSTE: (_ejecutar_ajuste, True),
    PROPOSITO_TRANSFERENCIA: (_ejecutar_transferencia, True),
    PROPOSITO_CREAR_PRODUCTO: (_ejecutar_crear_producto, False),
    PROPOSITO_EDITAR_PRODUCTO: (_ejecutar_editar_producto, False),
    PROPOSITO_ELIMINAR_PRODUCTO: (_ejecutar_eliminar_producto, False),
}


# Ejecuta cualquier acción preparada y aprobada por el usuario.
def confirmar_accion(db: Session, *, token: str, usuario: Usuario) -> dict:
    datos = _decodificar_base(token, usuario)
    jti = datos["jti"]
    ejecutor, usa_kardex = _EJECUTORES[datos["proposito"]]

    claimed = _reclamar_jti(db, jti, verificar_kardex=usa_kardex)
    try:
        return ejecutor(db, datos, usuario)
    except AccionYaEjecutadaError:
        raise
    except Exception:
        if claimed is True:
            cache.release_claim(f"copilot:jti:{jti}")
        raise


# Alias mantenido por compatibilidad con tests existentes
def confirmar_ingreso(db: Session, *, token: str, usuario: Usuario) -> dict:
    return confirmar_accion(db, token=token, usuario=usuario)
