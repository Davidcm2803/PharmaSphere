import logging
from dataclasses import dataclass
from typing import Any, Callable, List, Optional, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.recipe_model import Receta
from app.models.sale_model import Venta
from app.models.user_model import Usuario
from app.rag.retriever import BuscadorNoDisponibleError
from app.services import (
    directory_service,
    product_service,
    rag_service,
    support_ticket_service,
)

logger = logging.getLogger(__name__)

Resultado = Tuple[Any, List[dict]]
_MARGEN_FUENTES = 0.05
# multilingual-e5-small suele puntuar ruido no relacionado alrededor de 0.78-0.80
# y coincidencias reales por encima de 0.83; 0.82 corta alucinaciones por ruido
_SCORE_MINIMO_PUBLICO = 0.82


class ArgumentoInvalidoError(Exception):
    pass


@dataclass(frozen=True)
class Contexto:
    db: Session
    usuario: "Usuario"


def _fuente(tipo: str, titulo: str) -> dict:
    return {"tipo": tipo, "titulo": titulo, "detalle": None}


def _buscar_conocimiento(ctx: Contexto, args: dict) -> Resultado:
    pregunta = str(args.get("pregunta") or "").strip()
    if not pregunta:
        raise ArgumentoInvalidoError("Falta la pregunta a buscar")
    resultados = rag_service.buscar(pregunta, limite=4, solo_publico=True)
    # Filtra fragmentos con similitud baja para evitar que el modelo alucine con texto irrelevante
    relevantes = [r for r in resultados if r.get("score", 0) >= _SCORE_MINIMO_PUBLICO]
    if not relevantes:
        return {
            "fragmentos": [],
            "nota": "No encontré documentos públicos suficientemente relacionados. No inventes información.",
        }, []

    datos = {
        "fragmentos": [
            {"titulo": r["titulo"], "texto": r["fragmento"]} for r in relevantes
        ]
    }
    mejor = max(r["score"] for r in relevantes)
    fuentes, vistos = [], set()
    for r in relevantes:
        if r["score"] < mejor - _MARGEN_FUENTES or r["titulo"] in vistos:
            continue
        vistos.add(r["titulo"])
        fuentes.append(_fuente("documento", r["titulo"]))
    return datos, fuentes


def _consultar_producto(ctx: Contexto, args: dict) -> Resultado:
    nombre = str(args.get("nombre_producto") or "").strip()
    if not nombre:
        raise ArgumentoInvalidoError("Falta el nombre del producto")
    filas = directory_service.list_products(ctx.db, q=nombre, categoria=None, limite=5)
    if not filas:
        return {"productos": [], "nota": "No encontré ese producto en el catálogo"}, []

    # solo campos de cara al publico: nunca costo, ni stock exacto por sucursal
    publicos = [
        {
            "nombre": p["producto"],
            "categoria": p["categoria"],
            "precio": p["precio"],
            "requiere_receta": p["requiere_receta"],
            "disponible": p["stock_total"] > 0,
        }
        for p in filas
    ]
    return {"productos": publicos}, [_fuente("producto", nombre)]


def _explorar_catalogo(ctx: Contexto, args: dict) -> Resultado:
    categoria = str(args.get("categoria") or "").strip()
    solo_venta_libre = args.get("solo_venta_libre") is True

    if not categoria:
        categorias = product_service.list_categories(ctx.db)
        return {
            "categorias": categorias,
            "nota": "Estas son las categorías disponibles en el catálogo de PharmaSphere.",
        }, [_fuente("base_de_datos", "Catálogo de categorías")]

    filas = directory_service.list_products(ctx.db, q="", categoria=categoria, limite=12)
    if solo_venta_libre:
        filas = [p for p in filas if not p["requiere_receta"]]
    if not filas:
        categorias = product_service.list_categories(ctx.db)
        return {
            "productos": [],
            "categorias_disponibles": categorias,
            "nota": "No hay productos activos en esa categoría.",
        }, []

    publicos = [
        {
            "nombre": p["producto"],
            "categoria": p["categoria"],
            "precio": p["precio"],
            "requiere_receta": p["requiere_receta"],
            "disponible": p["stock_total"] > 0,
        }
        for p in filas
    ]
    return {"categoria": categoria, "productos": publicos}, [
        _fuente("base_de_datos", f"Catálogo · {categoria}")
    ]


def _consultar_mis_pedidos(ctx: Contexto, args: dict) -> Resultado:
    if not ctx.usuario.id_cliente:
        return {"pedidos": [], "nota": "No tienes un perfil de cliente con pedidos registrados."}, []
    ventas = (
        ctx.db.scalars(
            select(Venta)
            .options(joinedload(Venta.sucursal))
            .where(Venta.id_cliente == ctx.usuario.id_cliente)
            .order_by(Venta.fecha.desc())
            .limit(5)
        )
        .unique()
        .all()
    )
    if not ventas:
        return {"pedidos": [], "nota": "Aún no tienes pedidos registrados en PharmaSphere."}, []
    pedidos = [
        {
            "id_pedido": v.id_venta,
            "fecha": v.fecha.strftime("%Y-%m-%d %H:%M") if v.fecha else None,
            "sucursal": v.sucursal.nombre if v.sucursal else None,
            "tipo": v.tipo,
            "estado": v.estado,
            "total": float(v.total),
        }
        for v in ventas
    ]
    return {"pedidos": pedidos}, [_fuente("base_de_datos", "Mis pedidos")]


def _consultar_mis_recetas(ctx: Contexto, args: dict) -> Resultado:
    if not ctx.usuario.id_cliente:
        return {"recetas": [], "nota": "No tienes un perfil de cliente con recetas registradas."}, []
    recetas = (
        ctx.db.scalars(
            select(Receta)
            .options(joinedload(Receta.producto))
            .where(Receta.id_cliente == ctx.usuario.id_cliente)
            .order_by(Receta.fecha.desc(), Receta.id_receta.desc())
            .limit(8)
        )
        .unique()
        .all()
    )
    if not recetas:
        return {"recetas": [], "nota": "No tienes recetas médicas registradas todavía."}, []
    salida = [
        {
            "id_receta": r.id_receta,
            "producto": r.producto.nombre if r.producto else None,
            "estado": r.estado,
            "cantidad": r.cantidad,
            "vigencia_hasta": r.vigencia_hasta.isoformat() if r.vigencia_hasta else None,
        }
        for r in recetas
    ]
    return {"recetas": salida}, [_fuente("base_de_datos", "Mis recetas")]


def _listar_sucursales(ctx: Contexto, args: dict) -> Resultado:
    filas = directory_service.list_branches(ctx.db, solo_activas=True)
    if not filas:
        return {"sucursales": []}, []
    publicas = [{"nombre": s["nombre"], "direccion": s.get("direccion"), "telefono": s.get("telefono")} for s in filas]
    return {"sucursales": publicas}, [_fuente("base_de_datos", "Sucursales")]


def _escalar_a_encargado(ctx: Contexto, args: dict) -> Resultado:
    motivo = str(args.get("motivo") or "El usuario pidió hablar con un encargado").strip()
    mensaje = str(args.get("resumen_conversacion") or motivo).strip()
    caso = support_ticket_service.crear_caso(
        ctx.db, usuario=ctx.usuario, nivel="moderado", motivo=motivo, mensaje=mensaje
    )
    datos = {
        "estado": "escalado",
        "referencia": caso.id_caso,
        "nota": "Caso registrado para un encargado. Informa al usuario la referencia.",
    }
    return datos, []


@dataclass(frozen=True)
class Herramienta:
    nombre: str
    descripcion: str
    parametros: dict
    funcion: Callable[[Contexto, dict], Resultado]


def _opcional(esquema: dict) -> dict:
    tipo = esquema["type"]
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
            "Busca en fichas públicas de medicamentos y preguntas frecuentes (cómo comprar, "
            "retiro en sucursal, cómo subir recetas, devoluciones, advertencias generales). "
            "Úsala antes de responder sobre uso de medicamentos o funcionamiento de la tienda.",
            _params({"pregunta": {"type": "string"}}, ["pregunta"]),
            _buscar_conocimiento,
        ),
        Herramienta(
            "consultar_producto",
            "Precio, categoría, si requiere receta y disponibilidad general de un "
            "producto del catálogo. Úsala siempre antes de hablar de un producto o precio.",
            _params({"nombre_producto": {"type": "string"}}, ["nombre_producto"]),
            _consultar_producto,
        ),
        Herramienta(
            "explorar_catalogo",
            "Lista las categorías disponibles (si no pasas categoría) o los productos "
            "activos de una categoría específica. Úsala para orientar al cliente sobre qué "
            "productos existen en PharmaSphere sin inventar ninguno.",
            _params(
                {
                    "categoria": {"type": "string", "description": "Categoría a explorar, opcional"},
                    "solo_venta_libre": {
                        "type": "boolean",
                        "description": "true = solo productos que no requieren receta",
                    },
                }
            ),
            _explorar_catalogo,
        ),
        Herramienta(
            "consultar_mis_pedidos",
            "Últimos pedidos del cliente autenticado con fecha, sucursal, estado y total. "
            "Úsala cuando pregunte por sus compras o estado de pedido.",
            {"type": "object", "properties": {}},
            _consultar_mis_pedidos,
        ),
        Herramienta(
            "consultar_mis_recetas",
            "Recetas médicas del cliente autenticado con medicamento, estado y vigencia. "
            "Úsala cuando pregunte por sus recetas subidas o vigentes.",
            {"type": "object", "properties": {}},
            _consultar_mis_recetas,
        ),
        Herramienta(
            "listar_sucursales",
            "Sucursales activas con dirección y teléfono.",
            {"type": "object", "properties": {}},
            _listar_sucursales,
        ),
        Herramienta(
            "escalar_a_encargado",
            "Registra el caso para que un encargado humano contacte al usuario. "
            "Úsala si el usuario pide hablar con una persona, o necesita una "
            "receta/autorización que tú no puedes dar.",
            _params(
                {
                    "motivo": {"type": "string"},
                    "resumen_conversacion": {"type": "string"},
                },
                ["motivo"],
            ),
            _escalar_a_encargado,
        ),
    ]
}


def definiciones() -> List[dict]:
    return [
        {"type": "function", "function": {"name": h.nombre, "description": h.descripcion, "parameters": h.parametros}}
        for h in HERRAMIENTAS.values()
    ]


def ejecutar(ctx: Contexto, nombre: str, args: dict) -> Resultado:
    herramienta = HERRAMIENTAS.get(nombre)
    if herramienta is None:
        return {"error": f"La herramienta «{nombre}» no existe"}, []
    try:
        return herramienta.funcion(ctx, args)
    except BuscadorNoDisponibleError:
        raise
    except (ArgumentoInvalidoError, rag_service.BusquedaError) as exc:
        return {"error": str(exc)}, []
    except Exception:
        logger.exception("Falló la herramienta cliente %s", nombre)
        ctx.db.rollback()
        return {"error": "No se pudo consultar la información"}, []