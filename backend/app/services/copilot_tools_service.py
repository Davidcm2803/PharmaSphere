import logging
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import Decimal, InvalidOperation
from typing import Any, Callable, List, Optional, Tuple

from sqlalchemy.orm import Session

from app.core.config import settings
from app.rag.retriever import BuscadorNoDisponibleError
from app.services import (
    copilot_actions_service,
    directory_service,
    forecast_service,
    inventory_service,
    lot_service,
    product_service,
    rag_service,
    report_service,
    sales_service,
)

logger = logging.getLogger(__name__)

_LIMITE_FILAS = 30
_MARGEN_FUENTES = 0.05

# (datos para el LLM, fuentes para el usuario)
Resultado = Tuple[Any, List[dict]]

# Contrato con modulos que aun estan vacios. Se buscan por nombre (getattr),
# así que al crearlos las herramientas funcionan sin tocar este archivo:
#   sales_service.sales_summary(db, *, desde, hasta) -> dict
#   report_service.top_products(db, *, desde, hasta, limite) -> list[dict]
# Deben devolver datos serializables a JSON nada mas
_NO_DISPONIBLE = {
    "disponible": False,
    "nota": "Esta consulta todavía no está implementada en el sistema",
}


class ArgumentoInvalidoError(Exception):
    pass


@dataclass(frozen=True)
class Contexto:
    db: Session
    id_usuario: int
    rol: str


def _fuente(tipo: str, titulo: str, detalle: Optional[str] = None) -> dict:
    return {"tipo": tipo, "titulo": titulo, "detalle": detalle}


def _bd(titulo: str, detalle: str) -> List[dict]:
    return [_fuente("base_de_datos", titulo, detalle)]


def _entero(valor, defecto, minimo: int, maximo: int):
    try:
        numero = int(valor)
    except (TypeError, ValueError):
        return defecto
    return max(minimo, min(maximo, numero))


def _fecha(valor, nombre: str) -> date:
    try:
        return date.fromisoformat(str(valor))
    except ValueError:
        raise ArgumentoInvalidoError(f"{nombre} debe tener formato AAAA-MM-DD")


def _fila_inventario(f: dict) -> dict:
    return {
        "producto": f["producto_nombre"],
        "sucursal": f["sucursal_nombre"],
        "cantidad": f["cantidad"],
        "stock_minimo": f["stock_minimo"],
        "stock_bajo": f["stock_bajo"],
    }


def _inventario_datos(filas: List[dict]) -> dict:
    return {
        "total": len(filas),
        "inventario": [_fila_inventario(f) for f in filas[:_LIMITE_FILAS]],
    }


# lectura: documentos 


def _buscar_conocimiento(ctx: Contexto, args: dict) -> Resultado:
    pregunta = str(args.get("pregunta") or "").strip()
    if not pregunta:
        raise ArgumentoInvalidoError("Falta la pregunta a buscar")
    resultados = rag_service.buscar(pregunta, _entero(args.get("limite"), 3, 1, 5))
    if not resultados:
        return {"fragmentos": [], "nota": "No hay documentos relacionados"}, []

    datos = {
        "fragmentos": [
            {"origen": r["origen"], "titulo": r["titulo"], "texto": r["fragmento"]}
            for r in resultados
        ]
    }
    mejor = max(r["score"] for r in resultados)
    fuentes, vistos = [], set()
    for r in resultados:
        if r["score"] < mejor - _MARGEN_FUENTES:
            continue
        tipo = "producto" if r["origen"] == "producto" else "documento"
        if (tipo, r["titulo"]) in vistos:
            continue
        vistos.add((tipo, r["titulo"]))
        fuentes.append(_fuente(tipo, r["titulo"]))
    return datos, fuentes


#  lectura: inventario 


def _consultar_stock(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre_producto") or "").strip()
    if not nombre:
        raise ArgumentoInvalidoError("Falta el nombre del producto")
    filas = inventory_service.list_inventory(
        ctx.db, id_sucursal=None, id_producto=None, q=nombre, low_stock=False
    )
    if not filas:
        return {
            "total": 0,
            "inventario": [],
            "nota": "No hay inventario registrado para ese nombre",
        }, []
    return _inventario_datos(filas), _bd("Inventario", f"Stock de «{nombre}»")


def _productos_stock_bajo(ctx: Contexto, args: dict) -> Resultado:
    filas = inventory_service.list_inventory(
        ctx.db,
        id_sucursal=_entero(args.get("id_sucursal"), None, 1, 10**9),
        id_producto=None,
        q=None,
        low_stock=True,
    )
    if not filas:
        menores = inventory_service.list_stock_totals(ctx.db, limite=5, ascendente=True)
        return {
            "total": 0,
            "inventario": [],
            "nota": (
                "Ningún producto está por debajo de su stock mínimo (puede que el "
                "mínimo no esté configurado). Estos son los de menor stock total."
            ),
            "menor_stock": menores,
        }, _bd("Inventario", "Productos con menor stock")
    return _inventario_datos(filas), _bd("Inventario", "Productos con stock bajo")


def _ranking_stock(ctx: Contexto, args: dict) -> Resultado:
    menor = str(args.get("orden") or "mayor").lower() == "menor"
    limite = _entero(args.get("limite"), 5, 1, 10)
    filas = inventory_service.list_stock_totals(ctx.db, limite=limite, ascendente=menor)
    if not filas:
        return {
            "productos": [],
            "nota": "No hay productos con inventario registrado",
        }, []
    datos = {"orden": "menor" if menor else "mayor", "productos": filas}
    return datos, _bd("Inventario", "Ranking de stock por producto")


def _buscar_productos(ctx: Contexto, args: dict) -> Resultado:
    filas = directory_service.list_products(
        ctx.db,
        q=str(args.get("q") or ""),
        categoria=str(args.get("categoria") or ""),
        limite=_entero(args.get("limite"), 15, 1, _LIMITE_FILAS),
    )
    if not filas:
        return {"productos": [], "nota": "No hay productos que coincidan"}, []
    return {"total": len(filas), "productos": filas}, _bd("Productos", "Catálogo")


def _productos_por_vencer(ctx: Contexto, args: dict) -> Resultado:
    hoy = date.today()
    if args.get("este_mes") is True:
        # desde el dia 1 para incluir lo que ya venció este mes
        desde = hoy.replace(day=1)
        hasta = (desde.replace(day=28) + timedelta(days=4)).replace(day=1) - timedelta(days=1)
    else:
        desde, hasta = hoy, hoy + timedelta(days=_entero(args.get("dias"), 30, 1, 365))

    filas = lot_service.list_expiring(ctx.db, desde=desde, hasta=hasta, limite=_LIMITE_FILAS)
    rango = {"desde": desde.isoformat(), "hasta": hasta.isoformat()}
    if not filas:
        return {**rango, "lotes": [], "nota": "No hay lotes que venzan en ese rango"}, []
    lotes = [
        {
            "producto": f["producto_nombre"],
            "sucursal": f["sucursal_nombre"],
            "numero_lote": f["numero_lote"],
            "fecha_vencimiento": f["fecha_vencimiento"],
            "cantidad": f["cantidad"],
            "ya_vencido": f["ya_vencido"],
        }
        for f in filas
    ]
    return {**rango, "lotes": lotes}, _bd("Lotes", f"Vencimientos del {desde} al {hasta}")


#  lectura: ventas (pendientes de implementar) 


def _ventas_por_rango(ctx: Contexto, args: dict) -> Resultado:
    desde, hasta = _fecha(args.get("desde"), "desde"), _fecha(args.get("hasta"), "hasta")
    if desde > hasta:
        raise ArgumentoInvalidoError("desde no puede ser mayor que hasta")
    resumen = getattr(sales_service, "sales_summary", None)
    if resumen is None:
        return _NO_DISPONIBLE, []
    datos = {
        "desde": desde.isoformat(),
        "hasta": hasta.isoformat(),
        "resumen": resumen(ctx.db, desde=desde, hasta=hasta),
    }
    return datos, _bd("Ventas", f"Del {desde} al {hasta}")


def _top_productos(ctx: Contexto, args: dict) -> Resultado:
    hoy = date.today()
    desde = _fecha(args["desde"], "desde") if args.get("desde") else hoy - timedelta(days=30)
    hasta = _fecha(args["hasta"], "hasta") if args.get("hasta") else hoy
    if desde > hasta:
        raise ArgumentoInvalidoError("desde no puede ser mayor que hasta")
    top = getattr(report_service, "top_products", None)
    if top is None:
        return _NO_DISPONIBLE, []
    limite = _entero(args.get("limite"), 5, 1, 10)
    datos = {
        "desde": desde.isoformat(),
        "hasta": hasta.isoformat(),
        "productos": top(ctx.db, desde=desde, hasta=hasta, limite=limite),
    }
    return datos, _bd("Ventas", f"Top productos del {desde} al {hasta}")


#  lectura: tendencias y reposición (solo admin, igual que los reportes)


def _parametros_pronostico(args: dict) -> dict:
    return {
        "semanas": _entero(args.get("semanas"), forecast_service.SEMANAS_POR_DEFECTO, 1, 26),
        "dias_cobertura": _entero(
            args.get("dias_cobertura"), forecast_service.DIAS_COBERTURA_POR_DEFECTO, 1, 90
        ),
        "id_sucursal": _entero(args.get("id_sucursal"), None, 1, 10**9),
    }


def _fila_pronostico(i: dict) -> dict:
    return {
        "producto": i["nombre"],
        "sucursal": i["sucursal"],
        "stock_actual": i["stock_actual"],
        "stock_minimo": i["stock_minimo"],
        "promedio_semanal": i["promedio_semanal"],
        "tendencia": i["tendencia"],
        "variacion_pct": i["variacion_pct"],
        "dias_de_stock": i["dias_de_stock"],
        "cantidad_sugerida": i["cantidad_sugerida"],
        "prioridad": i["prioridad"],
        "explicacion": i["explicacion"],
    }


def _recomendaciones_reposicion(ctx: Contexto, args: dict) -> Resultado:
    params = _parametros_pronostico(args)
    limite = _entero(args.get("limite"), 10, 1, 15)
    pronostico = forecast_service.get_forecast(ctx.db, **params, solo_reposicion=True)
    items = pronostico["items"]
    base = {
        "ventas_desde": pronostico["ventana_reciente"]["desde"],
        "ventas_hasta": pronostico["ventana_reciente"]["hasta"],
        "dias_cobertura": params["dias_cobertura"],
    }
    if not items:
        return {
            **base,
            "total": 0,
            "recomendaciones": [],
            "nota": "Con las ventas recientes, ningún producto necesita reposición",
        }, []
    datos = {
        **base,
        "total": len(items),
        "unidades_sugeridas_total": pronostico["resumen"]["unidades_sugeridas"],
        "recomendaciones": [_fila_pronostico(i) for i in items[:limite]],
    }
    return datos, _bd(
        "Ventas e inventario",
        f"Reposición según las ventas de las últimas {params['semanas']} semanas",
    )


def _tendencia_ventas(ctx: Contexto, args: dict) -> Resultado:
    params = _parametros_pronostico(args)
    nombre = str(args.get("nombre_producto") or "").strip() or None
    limite = _entero(args.get("limite"), 10, 1, 15)
    pronostico = forecast_service.get_forecast(ctx.db, **params, q=nombre)
    items = pronostico["items"]
    if not items:
        return {"total": 0, "productos": [], "nota": "No hay productos que coincidan"}, []
    datos = {
        "ventas_desde": pronostico["ventana_reciente"]["desde"],
        "ventas_hasta": pronostico["ventana_reciente"]["hasta"],
        "total": len(items),
        "productos": [_fila_pronostico(i) for i in items[:limite]],
    }
    return datos, _bd(
        "Ventas e inventario",
        f"Tendencia de ventas de las últimas {params['semanas']} semanas",
    )


#  lectura: directorio 


def _listar_sucursales(ctx: Contexto, args: dict) -> Resultado:
    filas = directory_service.list_branches(
        ctx.db, solo_activas=args.get("incluir_inactivas") is not True
    )
    if not filas:
        return {"sucursales": [], "nota": "No hay sucursales registradas"}, []
    return {"total": len(filas), "sucursales": filas}, _bd(
        "Sucursales", "Listado de sucursales"
    )


def _listar_empleados(ctx: Contexto, args: dict) -> Resultado:
    filas = directory_service.list_employees(
        ctx.db,
        solo_activos=args.get("incluir_inactivos") is not True,
        q=str(args.get("q") or ""),
    )
    if not filas:
        return {"empleados": [], "nota": "No hay empleados que coincidan"}, []
    return {"total": len(filas), "empleados": filas}, _bd(
        "Empleados", "Listado de empleados"
    )


def _listar_proveedores(ctx: Contexto, args: dict) -> Resultado:
    filas = directory_service.list_suppliers(
        ctx.db,
        solo_activos=args.get("incluir_inactivos") is not True,
        q=str(args.get("q") or ""),
        producto=str(args.get("producto") or ""),
    )
    if not filas:
        return {"proveedores": [], "nota": "No hay proveedores que coincidan"}, []
    return {"total": len(filas), "proveedores": filas}, _bd(
        "Proveedores", "Listado de proveedores"
    )


#  escritura: nunca guarda 

def _cantidad_ingreso(valor) -> int:
    if isinstance(valor, bool) or (isinstance(valor, float) and not valor.is_integer()):
        raise ArgumentoInvalidoError("La cantidad debe ser un número entero")
    try:
        cantidad = int(valor)
    except (TypeError, ValueError):
        raise ArgumentoInvalidoError("La cantidad debe ser un número entero")
    if not 1 <= cantidad <= settings.copilot_max_ingreso:
        raise ArgumentoInvalidoError(
            f"La cantidad debe estar entre 1 y {settings.copilot_max_ingreso}"
        )
    return cantidad


def _elegir(nombre_pedido: str, opciones: List[dict]) -> Tuple[Optional[dict], List[dict]]:
    """(elegido, candidatos) Elegido solo si hay coincidencia exacta o única."""
    exactas = [o for o in opciones if o["nombre"].lower() == nombre_pedido.lower()]
    if len(exactas) == 1:
        return exactas[0], opciones
    if len(opciones) == 1:
        return opciones[0], opciones
    return None, opciones


def _preparar_ingreso_stock(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre_producto") or "").strip()
    if not nombre:
        raise ArgumentoInvalidoError("Falta el nombre del producto")
    cantidad = _cantidad_ingreso(args.get("cantidad"))

    candidatos = directory_service.find_products(ctx.db, nombre)
    if not candidatos and " " in nombre:
        candidatos = directory_service.find_products(ctx.db, nombre.split()[0])
    if not candidatos:
        return {
            "estado": "producto_no_encontrado",
            "nota": (
                "No existe un producto activo con ese nombre. "
                "No lo crees ni adivines: díselo al usuario."
            ),
        }, []
    producto, _ = _elegir(nombre, candidatos)
    if producto is None:
        return {
            "estado": "ambiguo",
            "opciones": [c["nombre"] for c in candidatos],
            "nota": "Pregunta al usuario cuál de estos productos es.",
        }, []

    activas = directory_service.list_branches(ctx.db, solo_activas=True)
    if not activas:
        return {"estado": "sin_sucursales", "nota": "No hay sucursales activas."}, []
    opciones_sucursal = [s["nombre"] for s in activas]
    pedida = str(args.get("sucursal") or "").strip()
    if pedida:
        coinciden = [s for s in activas if pedida.lower() in s["nombre"].lower()]
        if not coinciden:
            return {"estado": "sucursal_no_encontrada", "opciones": opciones_sucursal}, []
        sucursal, _ = _elegir(pedida, coinciden)
        if sucursal is None:
            return {"estado": "ambiguo", "opciones": [s["nombre"] for s in coinciden]}, []
    elif len(activas) == 1:
        sucursal = activas[0]
    else:
        return {
            "estado": "falta_sucursal",
            "opciones": opciones_sucursal,
            "nota": "Pregunta en cuál sucursal ingresa la mercadería.",
        }, []

    numero_lote = str(args.get("numero_lote") or "").strip()
    fecha_texto = str(args.get("fecha_vencimiento") or "").strip()
    if not numero_lote or not fecha_texto:
        faltan = []
        if not numero_lote:
            faltan.append("numero_lote")
        if not fecha_texto:
            faltan.append("fecha_vencimiento")
        return {
            "estado": "falta_lote",
            "faltan": faltan,
            "nota": (
                "Todo ingreso se registra como un lote. Pregunta al usuario el número de lote "
                "y la fecha de vencimiento (AAAA-MM-DD). No los inventes."
            ),
        }, []
    if len(numero_lote) > 100:
        raise ArgumentoInvalidoError("El número de lote no puede superar 100 caracteres")
    try:
        vencimiento = date.fromisoformat(fecha_texto)
    except ValueError:
        raise ArgumentoInvalidoError("La fecha de vencimiento debe tener formato AAAA-MM-DD")
    if vencimiento <= date.today():
        raise ArgumentoInvalidoError("La fecha de vencimiento debe ser posterior a hoy")

    filas = inventory_service.get_product_stock(ctx.db, producto["id_producto"])
    actual = next(
        (f["cantidad"] for f in filas if f["id_sucursal"] == sucursal["id_sucursal"]), 0
    )
    resumen = (
        f"Agregar {cantidad} unidades de {producto['nombre']} en {sucursal['nombre']} "
        f"(lote {numero_lote}, vence {vencimiento.strftime('%d/%m/%Y')}; "
        f"stock: {actual} → {actual + cantidad})"
    )
    token = copilot_actions_service.crear_token_ingreso(
        id_usuario=ctx.id_usuario,
        id_producto=producto["id_producto"],
        producto=producto["nombre"],
        id_sucursal=sucursal["id_sucursal"],
        sucursal=sucursal["nombre"],
        cantidad=cantidad,
        numero_lote=numero_lote,
        fecha_vencimiento=vencimiento,
    )
    datos = {
        "estado": "pendiente_confirmacion",
        "resumen": resumen,
        "nota": "NADA se ha guardado todavía. Repite el resumen y pide confirmar.",
        # copilot_service lo separa, el LLM nunca ve el token
        "_accion": {"tipo": "ingreso_stock", "resumen": resumen, "token": token},
    }
    return datos, []


def _resolver_producto(db: Session, nombre: str) -> Tuple[Optional[dict], Optional[dict]]:
    candidatos = directory_service.find_products(db, nombre)
    if not candidatos and " " in nombre:
        candidatos = directory_service.find_products(db, nombre.split()[0])
    if not candidatos:
        return None, {
            "estado": "producto_no_encontrado",
            "nota": "No existe un producto activo con ese nombre. No lo inventes: díselo al usuario.",
        }
    producto, _ = _elegir(nombre, candidatos)
    if producto is None:
        return None, {
            "estado": "ambiguo",
            "opciones": [c["nombre"] for c in candidatos],
            "nota": "Pregunta al usuario cuál de estos productos es.",
        }
    return producto, None


def _resolver_sucursal(
    db: Session, pedida: str, *, etiqueta: str = "sucursal"
) -> Tuple[Optional[dict], Optional[dict]]:
    activas = directory_service.list_branches(db, solo_activas=True)
    if not activas:
        return None, {"estado": "sin_sucursales", "nota": "No hay sucursales activas."}
    opciones = [s["nombre"] for s in activas]
    if pedida:
        coinciden = [s for s in activas if pedida.lower() in s["nombre"].lower()]
        if not coinciden:
            return None, {"estado": "sucursal_no_encontrada", "campo": etiqueta, "opciones": opciones}
        sucursal, _ = _elegir(pedida, coinciden)
        if sucursal is None:
            return None, {
                "estado": "ambiguo",
                "campo": etiqueta,
                "opciones": [s["nombre"] for s in coinciden],
            }
        return sucursal, None
    if len(activas) == 1:
        return activas[0], None
    return None, {
        "estado": "falta_sucursal",
        "campo": etiqueta,
        "opciones": opciones,
        "nota": f"Pregunta cuál es la {etiqueta}.",
    }


def _decimal_positivo(valor, nombre: str, *, permitir_cero: bool = False) -> Decimal:
    if isinstance(valor, bool):
        raise ArgumentoInvalidoError(f"{nombre} debe ser un número válido")
    try:
        dec = Decimal(str(valor)).quantize(Decimal("0.01"))
    except (InvalidOperation, ValueError):
        raise ArgumentoInvalidoError(f"{nombre} debe ser un número válido")
    if permitir_cero:
        if dec < 0:
            raise ArgumentoInvalidoError(f"{nombre} no puede ser negativo")
    elif dec <= 0:
        raise ArgumentoInvalidoError(f"{nombre} debe ser mayor que 0")
    return dec


def _preparar_ajuste_stock(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre_producto") or "").strip()
    if not nombre:
        raise ArgumentoInvalidoError("Falta el nombre del producto")

    cantidad_raw = args.get("cantidad")
    stock_minimo_raw = args.get("stock_minimo")
    cantidad = 0
    if cantidad_raw is not None:
        if isinstance(cantidad_raw, bool) or (
            isinstance(cantidad_raw, float) and not cantidad_raw.is_integer()
        ):
            raise ArgumentoInvalidoError("La cantidad debe ser un número entero")
        try:
            cantidad = int(cantidad_raw)
        except (TypeError, ValueError):
            raise ArgumentoInvalidoError("La cantidad debe ser un número entero")
        if cantidad > 0:
            raise ArgumentoInvalidoError(
                "Para sumar stock usa preparar_ingreso_stock (requiere lote y vencimiento). "
                "Aquí usa un entero negativo para restar unidades, o 0 si solo cambias stock_minimo."
            )
        if cantidad < -settings.copilot_max_ingreso:
            raise ArgumentoInvalidoError(
                f"No se pueden retirar más de {settings.copilot_max_ingreso} unidades a la vez"
            )

    stock_minimo = None
    if stock_minimo_raw is not None:
        if isinstance(stock_minimo_raw, bool):
            raise ArgumentoInvalidoError("stock_minimo debe ser un entero >= 0")
        try:
            stock_minimo = int(stock_minimo_raw)
        except (TypeError, ValueError):
            raise ArgumentoInvalidoError("stock_minimo debe ser un entero >= 0")
        if stock_minimo < 0:
            raise ArgumentoInvalidoError("stock_minimo no puede ser negativo")

    if cantidad == 0 and stock_minimo is None:
        raise ArgumentoInvalidoError(
            "Indica una cantidad negativa a retirar o un nuevo stock_minimo"
        )

    motivo = str(args.get("motivo") or "").strip() or None
    if cantidad < 0 and (not motivo or len(motivo) < 3):
        return {
            "estado": "falta_motivo",
            "nota": "Pregunta al usuario el motivo del retiro o ajuste (ej. merma, daño, conteo físico). No lo inventes.",
        }, []

    producto, err = _resolver_producto(ctx.db, nombre)
    if err:
        return err, []
    sucursal, err = _resolver_sucursal(ctx.db, str(args.get("sucursal") or "").strip())
    if err:
        return err, []

    filas = inventory_service.get_product_stock(ctx.db, producto["id_producto"])
    actual = next(
        (f["cantidad"] for f in filas if f["id_sucursal"] == sucursal["id_sucursal"]), 0
    )
    if cantidad < 0 and actual + cantidad < 0:
        return {
            "estado": "stock_insuficiente",
            "stock_actual": actual,
            "nota": f"En {sucursal['nombre']} solo hay {actual} unidades; no se pueden retirar {abs(cantidad)}.",
        }, []

    partes = []
    if cantidad < 0:
        partes.append(
            f"Retirar {abs(cantidad)} unidades de {producto['nombre']} en {sucursal['nombre']} "
            f"(motivo: {motivo}; stock: {actual} → {actual + cantidad})"
        )
    if stock_minimo is not None:
        partes.append(
            f"Cambiar stock mínimo de {producto['nombre']} en {sucursal['nombre']} a {stock_minimo}"
        )
    resumen = ". ".join(partes)

    token = copilot_actions_service.crear_token_ajuste(
        id_usuario=ctx.id_usuario,
        id_producto=producto["id_producto"],
        producto=producto["nombre"],
        id_sucursal=sucursal["id_sucursal"],
        sucursal=sucursal["nombre"],
        cantidad=cantidad,
        motivo=motivo,
        stock_minimo=stock_minimo,
    )
    return {
        "estado": "pendiente_confirmacion",
        "resumen": resumen,
        "nota": "NADA se ha guardado todavía. Repite el resumen y pide confirmar.",
        "_accion": {"tipo": "ajuste_stock", "resumen": resumen, "token": token},
    }, []


def _preparar_transferencia_stock(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre_producto") or "").strip()
    if not nombre:
        raise ArgumentoInvalidoError("Falta el nombre del producto")
    cantidad = _cantidad_ingreso(args.get("cantidad"))

    producto, err = _resolver_producto(ctx.db, nombre)
    if err:
        return err, []

    origen_txt = str(args.get("sucursal_origen") or "").strip()
    destino_txt = str(args.get("sucursal_destino") or "").strip()
    if not origen_txt or not destino_txt:
        activas = [s["nombre"] for s in directory_service.list_branches(ctx.db, solo_activas=True)]
        return {
            "estado": "falta_sucursal",
            "opciones": activas,
            "nota": "Pregunta cuál es la sucursal de origen y cuál la de destino.",
        }, []

    origen, err = _resolver_sucursal(ctx.db, origen_txt, etiqueta="sucursal de origen")
    if err:
        return err, []
    destino, err = _resolver_sucursal(ctx.db, destino_txt, etiqueta="sucursal de destino")
    if err:
        return err, []
    if origen["id_sucursal"] == destino["id_sucursal"]:
        raise ArgumentoInvalidoError("La sucursal de origen y destino deben ser distintas")

    filas = inventory_service.get_product_stock(ctx.db, producto["id_producto"])
    stock_origen = next(
        (f["cantidad"] for f in filas if f["id_sucursal"] == origen["id_sucursal"]), 0
    )
    stock_destino = next(
        (f["cantidad"] for f in filas if f["id_sucursal"] == destino["id_sucursal"]), 0
    )
    if stock_origen < cantidad:
        return {
            "estado": "stock_insuficiente",
            "stock_origen": stock_origen,
            "nota": f"En {origen['nombre']} solo hay {stock_origen} unidades disponibles.",
        }, []

    motivo = str(args.get("motivo") or "").strip() or None
    resumen = (
        f"Transferir {cantidad} unidades de {producto['nombre']} "
        f"de {origen['nombre']} ({stock_origen} → {stock_origen - cantidad}) "
        f"a {destino['nombre']} ({stock_destino} → {stock_destino + cantidad})"
    )
    if motivo:
        resumen += f" · Motivo: {motivo}"

    token = copilot_actions_service.crear_token_transferencia(
        id_usuario=ctx.id_usuario,
        id_producto=producto["id_producto"],
        producto=producto["nombre"],
        id_origen=origen["id_sucursal"],
        origen=origen["nombre"],
        id_destino=destino["id_sucursal"],
        destino=destino["nombre"],
        cantidad=cantidad,
        motivo=motivo,
    )
    return {
        "estado": "pendiente_confirmacion",
        "resumen": resumen,
        "nota": "NADA se ha guardado todavía. Repite el resumen y pide confirmar.",
        "_accion": {"tipo": "transferencia_stock", "resumen": resumen, "token": token},
    }, []


def _preparar_crear_producto(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre") or "").strip()
    if len(nombre) < 2:
        raise ArgumentoInvalidoError("El nombre del producto debe tener al menos 2 caracteres")
    if args.get("precio") is None:
        return {
            "estado": "falta_precio",
            "nota": "Pregunta al usuario el precio de venta del producto. No lo inventes.",
        }, []

    precio = _decimal_positivo(args.get("precio"), "precio")
    costo = (
        _decimal_positivo(args.get("costo"), "costo", permitir_cero=True)
        if args.get("costo") is not None
        else Decimal("0")
    )
    categoria = str(args.get("categoria") or "").strip() or None
    descripcion = str(args.get("descripcion") or "").strip() or None
    requiere_receta = bool(args.get("requiere_receta")) if args.get("requiere_receta") is not None else False

    id_proveedor = None
    proveedor_nombre = str(args.get("proveedor") or "").strip()
    if proveedor_nombre:
        provs = directory_service.list_suppliers(ctx.db, solo_activos=True, q=proveedor_nombre)
        if not provs:
            todos = directory_service.list_suppliers(ctx.db, solo_activos=True)
            return {
                "estado": "proveedor_no_encontrado",
                "opciones": [p["nombre"] for p in todos],
                "nota": "No se encontró ese proveedor activo. Muestra las opciones o crea el producto sin proveedor.",
            }, []
        elegido, _ = _elegir(proveedor_nombre, provs)
        if elegido is None:
            return {
                "estado": "ambiguo",
                "opciones": [p["nombre"] for p in provs],
                "nota": "Pregunta cuál proveedor es.",
            }, []
        id_proveedor = elegido["id_proveedor"]

    detalles = [f"precio ₡{float(precio):,.2f}"]
    if categoria:
        detalles.append(f"categoría {categoria}")
    detalles.append("requiere receta" if requiere_receta else "venta libre")
    if proveedor_nombre and id_proveedor:
        detalles.append(f"proveedor {proveedor_nombre}")
    resumen = f"Crear producto «{nombre}» ({', '.join(detalles)})"

    token = copilot_actions_service.crear_token_crear_producto(
        id_usuario=ctx.id_usuario,
        nombre=nombre,
        precio=precio,
        costo=costo,
        categoria=categoria,
        descripcion=descripcion,
        requiere_receta=requiere_receta,
        id_proveedor=id_proveedor,
    )
    return {
        "estado": "pendiente_confirmacion",
        "resumen": resumen,
        "nota": "NADA se ha guardado todavía. Repite el resumen y pide confirmar.",
        "_accion": {"tipo": "crear_producto", "resumen": resumen, "token": token},
    }, []


def _preparar_editar_producto(ctx: Contexto, args: dict) -> Resultado:
    nombre_actual = str(args.get("nombre_producto") or "").strip()
    if not nombre_actual:
        raise ArgumentoInvalidoError("Falta el nombre del producto a editar")

    producto_ref, err = _resolver_producto(ctx.db, nombre_actual)
    if err:
        return err, []

    producto_db = product_service.get_product(ctx.db, producto_ref["id_producto"], only_active=False)
    if producto_db is None:
        return {"estado": "producto_no_encontrado"}, []

    cambios: dict[str, Any] = {}
    descripciones: List[str] = []

    if args.get("nuevo_nombre"):
        nuevo = str(args["nuevo_nombre"]).strip()
        if len(nuevo) < 2:
            raise ArgumentoInvalidoError("El nuevo nombre debe tener al menos 2 caracteres")
        cambios["nombre"] = nuevo
        descripciones.append(f"nombre: «{producto_db.nombre}» → «{nuevo}»")
    if args.get("precio") is not None:
        nuevo_precio = _decimal_positivo(args["precio"], "precio")
        cambios["precio"] = nuevo_precio
        descripciones.append(f"precio: ₡{float(producto_db.precio):,.2f} → ₡{float(nuevo_precio):,.2f}")
    if args.get("costo") is not None:
        nuevo_costo = _decimal_positivo(args["costo"], "costo", permitir_cero=True)
        cambios["costo"] = nuevo_costo
        descripciones.append("costo actualizado")
    if args.get("categoria") is not None:
        cat = str(args["categoria"]).strip() or None
        cambios["categoria"] = cat
        descripciones.append(f"categoría → {cat or 'sin categoría'}")
    if args.get("descripcion") is not None:
        desc = str(args["descripcion"]).strip() or None
        cambios["descripcion"] = desc
        descripciones.append("descripción actualizada")
    if args.get("requiere_receta") is not None:
        req = bool(args["requiere_receta"])
        cambios["requiere_receta"] = req
        descripciones.append("requiere receta" if req else "venta libre")

    if not cambios:
        raise ArgumentoInvalidoError(
            "Indica al menos un campo a modificar (precio, nuevo_nombre, categoria, descripcion, requiere_receta o costo)"
        )

    resumen = f"Editar «{producto_db.nombre}»: " + "; ".join(descripciones)
    token = copilot_actions_service.crear_token_editar_producto(
        id_usuario=ctx.id_usuario,
        id_producto=producto_db.id_producto,
        producto=producto_db.nombre,
        cambios=cambios,
    )
    return {
        "estado": "pendiente_confirmacion",
        "resumen": resumen,
        "nota": "NADA se ha guardado todavía. Repite el resumen y pide confirmar.",
        "_accion": {"tipo": "editar_producto", "resumen": resumen, "token": token},
    }, []


def _preparar_eliminar_producto(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre_producto") or "").strip()
    if not nombre:
        raise ArgumentoInvalidoError("Falta el nombre del producto a deshabilitar")

    producto, err = _resolver_producto(ctx.db, nombre)
    if err:
        return err, []

    stock_total = product_service.get_stock_total(ctx.db, producto["id_producto"])
    aviso_stock = (
        f" (tiene {stock_total} unidades en inventario)" if stock_total > 0 else " (sin stock actual)"
    )
    resumen = f"Deshabilitar producto «{producto['nombre']}» del catálogo{aviso_stock}"
    token = copilot_actions_service.crear_token_eliminar_producto(
        id_usuario=ctx.id_usuario,
        id_producto=producto["id_producto"],
        producto=producto["nombre"],
    )
    return {
        "estado": "pendiente_confirmacion",
        "resumen": resumen,
        "nota": "NADA se ha guardado todavía. Repite el resumen y pide confirmar.",
        "_accion": {"tipo": "eliminar_producto", "resumen": resumen, "token": token},
    }, []


# registro 


@dataclass(frozen=True)
class Herramienta:
    nombre: str
    descripcion: str
    parametros: dict
    funcion: Callable[[Contexto, dict], Resultado]
    solo_admin: bool = False


# los parametros opcionales aceptan null, el modelo a veces los manda así
# y Groq rechaza la llamada (400) si el schema no lo permite
def _opcional(esquema: dict) -> dict:
    tipo = esquema["type"]
    if "enum" in esquema:
        esquema = {**esquema, "enum": [*esquema["enum"], None]}
    return {**esquema, "type": [tipo, "null"]} if isinstance(tipo, str) else esquema


def _params(propiedades: dict, requeridos: Optional[List[str]] = None) -> dict:
    requeridos = requeridos or []
    propiedades = {
        nombre: esquema if nombre in requeridos else _opcional(esquema)
        for nombre, esquema in propiedades.items()
    }
    return {"type": "object", "properties": propiedades, "required": requeridos}


HERRAMIENTAS = {
    h.nombre: h
    for h in [
        Herramienta(
            "buscar_conocimiento",
            "Busca en documentos internos (manuales, políticas, fichas de "
            "medicamentos) y en el catálogo. Úsala para procedimientos, políticas "
            "de la farmacia e información de un medicamento.",
            _params(
                {
                    "pregunta": {
                        "type": "string",
                        "description": "Qué se quiere saber, en lenguaje natural",
                    }
                },
                ["pregunta"],
            ),
            _buscar_conocimiento,
        ),
        Herramienta(
            "consultar_stock",
            "Stock actual de un producto en cada sucursal. Usa solo el nombre "
            "principal (ej. 'paracetamol'), sin concentración ni presentación.",
            _params({"nombre_producto": {"type": "string"}}, ["nombre_producto"]),
            _consultar_stock,
        ),
        Herramienta(
            "productos_stock_bajo",
            "Productos cuyo stock está por debajo del mínimo, en todas las "
            "sucursales o en una.",
            _params(
                {
                    "id_sucursal": {
                        "type": "integer",
                        "description": "Opcional: limita a una sucursal",
                    }
                }
            ),
            _productos_stock_bajo,
        ),
        Herramienta(
            "ranking_stock",
            "Ranking de productos por stock total (suma de todas las sucursales). "
            "Úsala para 'qué productos tienen más inventario' o 'cuáles tienen menos'.",
            _params(
                {
                    "orden": {
                        "type": "string",
                        "enum": ["mayor", "menor"],
                        "description": "mayor = más stock primero",
                    },
                    "limite": {"type": "integer", "description": "1 a 10, por defecto 5"},
                }
            ),
            _ranking_stock,
        ),
        Herramienta(
            "buscar_productos",
            "Lista productos del catálogo con categoría, precio, si requiere receta "
            "y stock total. Úsala para 'qué productos tenemos', productos de una "
            "categoría o buscar por nombre.",
            _params(
                {
                    "q": {"type": "string", "description": "Parte del nombre, opcional"},
                    "categoria": {"type": "string", "description": "Opcional"},
                    "limite": {"type": "integer", "description": "1 a 30, por defecto 15"},
                }
            ),
            _buscar_productos,
        ),
        Herramienta(
            "productos_por_vencer",
            "Lotes con stock que vencen pronto. Para 'este mes' usa este_mes=true; "
            "para otros plazos usa dias (por defecto 30).",
            _params(
                {
                    "dias": {
                        "type": "integer",
                        "description": "Días hacia adelante desde hoy (1 a 365)",
                    },
                    "este_mes": {
                        "type": "boolean",
                        "description": "true = todo el mes en curso",
                    },
                }
            ),
            _productos_por_vencer,
        ),
        Herramienta(
            "ventas_por_rango",
            "Resumen de ventas entre dos fechas.",
            _params(
                {
                    "desde": {"type": "string", "description": "AAAA-MM-DD"},
                    "hasta": {"type": "string", "description": "AAAA-MM-DD"},
                },
                ["desde", "hasta"],
            ),
            _ventas_por_rango,
        ),
        Herramienta(
            "top_productos",
            "Productos más vendidos en un rango de fechas "
            "(por defecto, los últimos 30 días).",
            _params(
                {
                    "desde": {"type": "string", "description": "AAAA-MM-DD, opcional"},
                    "hasta": {"type": "string", "description": "AAAA-MM-DD, opcional"},
                    "limite": {"type": "integer", "description": "1 a 10, por defecto 5"},
                }
            ),
            _top_productos,
        ),
        Herramienta(
            "recomendaciones_reposicion",
            "Qué conviene comprar y en qué cantidad, según las ventas recientes y el "
            "stock mínimo, por producto y sucursal. Úsala para '¿qué debería comprar "
            "esta semana?' (con dias_cobertura=7) o '¿qué hay que reponer?'. Cada "
            "producto trae su 'explicacion': úsala para explicar de dónde sale la cantidad. "
            "Solo para administradores.",
            _params(
                {
                    "id_sucursal": {
                        "type": "integer",
                        "description": "Opcional: limita a una sucursal",
                    },
                    "dias_cobertura": {
                        "type": "integer",
                        "description": "Días de venta que debe cubrir la compra (1 a 90, por defecto 14)",
                    },
                    "semanas": {
                        "type": "integer",
                        "description": "Semanas de ventas recientes a promediar (1 a 26, por defecto 4)",
                    },
                    "limite": {"type": "integer", "description": "1 a 15, por defecto 10"},
                }
            ),
            _recomendaciones_reposicion,
            solo_admin=True,
        ),
        Herramienta(
            "tendencia_ventas",
            "Promedio de ventas por semana y mes, tendencia (sube, baja o estable) y días "
            "de stock restantes por producto y sucursal. Úsala para '¿cómo van las ventas "
            "de X?' o '¿cuántos días de stock quedan?'. Solo para administradores.",
            _params(
                {
                    "nombre_producto": {
                        "type": "string",
                        "description": "Opcional: nombre principal del producto (ej. 'paracetamol')",
                    },
                    "id_sucursal": {
                        "type": "integer",
                        "description": "Opcional: limita a una sucursal",
                    },
                    "semanas": {
                        "type": "integer",
                        "description": "Semanas de ventas recientes a promediar (1 a 26, por defecto 4)",
                    },
                    "limite": {"type": "integer", "description": "1 a 15, por defecto 10"},
                }
            ),
            _tendencia_ventas,
            solo_admin=True,
        ),
        Herramienta(
            "listar_sucursales",
            "Sucursales de la farmacia (activas por defecto) con dirección y teléfono.",
            _params({"incluir_inactivas": {"type": "boolean"}}),
            _listar_sucursales,
        ),
        Herramienta(
            "listar_empleados",
            "Empleados con puesto y sucursal (activos por defecto). "
            "Solo para administradores.",
            _params(
                {
                    "q": {"type": "string", "description": "Nombre o puesto, opcional"},
                    "incluir_inactivos": {"type": "boolean"},
                }
            ),
            _listar_empleados,
            solo_admin=True,
        ),
        Herramienta(
            "listar_proveedores",
            "Proveedores con contacto, teléfono y correo (activos por defecto). "
            "Con 'producto' devuelve el proveedor de ese producto. "
            "Solo para administradores.",
            _params(
                {
                    "q": {"type": "string", "description": "Nombre del proveedor, opcional"},
                    "producto": {
                        "type": "string",
                        "description": "Nombre del producto, opcional",
                    },
                    "incluir_inactivos": {"type": "boolean"},
                }
            ),
            _listar_proveedores,
            solo_admin=True,
        ),
        Herramienta(
            "preparar_ingreso_stock",
            "Prepara el ingreso de unidades de un producto al inventario. NO guarda "
            "nada: genera una confirmación que el usuario aprueba. Úsala cuando "
            "digan 'agrega/ingresa N unidades de X'. Usa exactamente la cantidad dicha. "
            "Todo ingreso es un lote: necesita número de lote y fecha de vencimiento "
            "que dé el usuario; si no los dijo, no los inventes.",
            _params(
                {
                    "nombre_producto": {
                        "type": "string",
                        "description": "Ej. 'Paracetamol 500 mg'",
                    },
                    "cantidad": {
                        "type": "integer",
                        "description": "Unidades que ingresan (entero positivo)",
                    },
                    "sucursal": {
                        "type": "string",
                        "description": "Nombre de la sucursal, solo si el usuario la dijo",
                    },
                    "numero_lote": {
                        "type": "string",
                        "description": "Número de lote, solo si el usuario lo dijo. Ej. 'PAR-004'",
                    },
                    "fecha_vencimiento": {
                        "type": "string",
                        "description": "Vencimiento del lote AAAA-MM-DD, solo si el usuario la dijo",
                    },
                },
                ["nombre_producto", "cantidad"],
            ),
            _preparar_ingreso_stock,
        ),
        Herramienta(
            "preparar_ajuste_stock",
            "Prepara un ajuste negativo de stock (merma, daño, conteo físico) o "
            "cambio de stock mínimo en una sucursal. NO guarda nada hasta confirmar. "
            "Para sumar stock usa preparar_ingreso_stock.",
            _params(
                {
                    "nombre_producto": {"type": "string", "description": "Nombre del producto"},
                    "cantidad": {
                        "type": "integer",
                        "description": "Entero negativo para retirar unidades (ej. -5), o 0 si solo cambia stock_minimo",
                    },
                    "sucursal": {"type": "string", "description": "Nombre de la sucursal"},
                    "motivo": {
                        "type": "string",
                        "description": "Motivo obligatorio si cantidad < 0 (ej. 'Merma por daño')",
                    },
                    "stock_minimo": {
                        "type": "integer",
                        "description": "Nuevo stock mínimo (>= 0), opcional",
                    },
                },
                ["nombre_producto"],
            ),
            _preparar_ajuste_stock,
        ),
        Herramienta(
            "preparar_transferencia_stock",
            "Prepara una transferencia de unidades de un producto entre dos sucursales "
            "activas. NO guarda nada hasta que el usuario confirme.",
            _params(
                {
                    "nombre_producto": {"type": "string", "description": "Nombre del producto"},
                    "cantidad": {"type": "integer", "description": "Unidades a transferir (> 0)"},
                    "sucursal_origen": {"type": "string", "description": "Sucursal desde donde sale"},
                    "sucursal_destino": {"type": "string", "description": "Sucursal hacia donde va"},
                    "motivo": {"type": "string", "description": "Motivo opcional"},
                },
                ["nombre_producto", "cantidad"],
            ),
            _preparar_transferencia_stock,
        ),
        Herramienta(
            "preparar_crear_producto",
            "Prepara la creación de un producto nuevo en el catálogo. NO guarda nada "
            "hasta confirmar. Solo para administradores.",
            _params(
                {
                    "nombre": {"type": "string", "description": "Nombre del producto"},
                    "precio": {"type": "number", "description": "Precio de venta (> 0)"},
                    "categoria": {"type": "string", "description": "Categoría, opcional"},
                    "descripcion": {"type": "string", "description": "Descripción breve, opcional"},
                    "costo": {"type": "number", "description": "Costo unitario (>= 0), opcional"},
                    "requiere_receta": {"type": "boolean", "description": "true si requiere receta"},
                    "proveedor": {"type": "string", "description": "Nombre del proveedor, opcional"},
                },
                ["nombre"],
            ),
            _preparar_crear_producto,
            solo_admin=True,
        ),
        Herramienta(
            "preparar_editar_producto",
            "Prepara la edición de un producto existente (precio, nombre, categoría, "
            "descripción, requiere_receta o costo). NO guarda nada hasta confirmar. "
            "Solo para administradores.",
            _params(
                {
                    "nombre_producto": {"type": "string", "description": "Nombre actual del producto"},
                    "nuevo_nombre": {"type": "string", "description": "Nuevo nombre, opcional"},
                    "precio": {"type": "number", "description": "Nuevo precio (> 0), opcional"},
                    "costo": {"type": "number", "description": "Nuevo costo (>= 0), opcional"},
                    "categoria": {"type": "string", "description": "Nueva categoría, opcional"},
                    "descripcion": {"type": "string", "description": "Nueva descripción, opcional"},
                    "requiere_receta": {"type": "boolean", "description": "Cambiar si requiere receta"},
                },
                ["nombre_producto"],
            ),
            _preparar_editar_producto,
            solo_admin=True,
        ),
        Herramienta(
            "preparar_eliminar_producto",
            "Prepara la deshabilitación (borrado lógico) de un producto activo del catálogo. "
            "NO borra nada hasta que el usuario confirme. Solo para administradores.",
            _params(
                {
                    "nombre_producto": {"type": "string", "description": "Nombre del producto a deshabilitar"},
                },
                ["nombre_producto"],
            ),
            _preparar_eliminar_producto,
            solo_admin=True,
        ),
    ]
}


# definiciones en formato tool calling, el rol filtra lo que el LLM puede ver
def definiciones(rol: str) -> List[dict]:
    return [
        {
            "type": "function",
            "function": {
                "name": h.nombre,
                "description": h.descripcion,
                "parameters": h.parametros,
            },
        }
        for h in HERRAMIENTAS.values()
        if not h.solo_admin or rol == "admin"
    ]


# si algo falla se le devuelve el error al LLM para que lo explique
def ejecutar(ctx: Contexto, nombre: str, args: dict) -> Resultado:
    herramienta = HERRAMIENTAS.get(nombre)
    if herramienta is None:
        return {"error": f"La herramienta «{nombre}» no existe"}, []
    if herramienta.solo_admin and ctx.rol != "admin":
        return {"error": "Esta consulta solo está disponible para administradores"}, []
    try:
        return herramienta.funcion(ctx, args)
    except BuscadorNoDisponibleError:
        raise
    except (ArgumentoInvalidoError, rag_service.BusquedaError) as exc:
        return {"error": str(exc)}, []
    except Exception:
        logger.exception("Falló la herramienta %s", nombre)
        ctx.db.rollback()
        return {"error": "No se pudo consultar la información"}, []