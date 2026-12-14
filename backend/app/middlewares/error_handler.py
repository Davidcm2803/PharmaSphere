import logging

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from slowapi.errors import RateLimitExceeded
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.rag.retriever import BuscadorNoDisponibleError

logger = logging.getLogger(__name__)

# En estos POST un body inválido responde 400; el resto de la API sigue con 422
_RUTAS_400 = ("/api/auth/login", "/api/auth/firebase", "/api/sales", "/api/purchases", "/api/ai")

_MENSAJES = {
    "missing": "es obligatorio",
    "greater_than": "debe ser mayor que {gt}",
    "greater_than_equal": "debe ser mayor o igual a {ge}",
    "less_than_equal": "debe ser menor o igual a {le}",
    "string_too_short": "debe tener al menos {min_length} caracteres",
    "string_too_long": "no puede superar {max_length} caracteres",
    "too_short": "debe tener al menos {min_length} elemento(s)",
    "too_long": "no puede tener más de {max_length} elementos",
}


def error_response(status_code: int, message: str, details=None, headers=None):
    """Formato uniforme para TODOS los errores de la API."""
    return JSONResponse(
        status_code=status_code,
        content={
            "success": False,
            "status_code": status_code,
            "message": message,
            "details": details,
        },
        headers=headers,
    )


async def http_exception_handler(request: Request, exc: StarletteHTTPException):
    return error_response(
        exc.status_code, str(exc.detail), headers=getattr(exc, "headers", None)
    )


def _traducir(err: dict) -> str:
    plantilla = _MENSAJES.get(err["type"])
    if plantilla:
        return plantilla.format(**err.get("ctx", {}))
    return err["msg"].removeprefix("Value error, ")


async def validation_exception_handler(request: Request, exc: RequestValidationError):
    details = [
        {"field": ".".join(str(p) for p in err["loc"][1:]), "message": _traducir(err)}
        for err in exc.errors()
    ]
    if request.method == "POST" and request.url.path.startswith(_RUTAS_400):
        resumen = "; ".join(
            f"{d['field']}: {d['message']}" if d["field"] else d["message"] for d in details
        )
        return error_response(400, f"Datos inválidos. {resumen}", details)
    return error_response(422, "Datos inválidos", details)


async def rate_limit_handler(request: Request, exc: RateLimitExceeded):
    return error_response(429, "Demasiadas solicitudes, espera un momento e intenta de nuevo")


async def buscador_handler(request: Request, exc: BuscadorNoDisponibleError):
    logger.error("Qdrant o embeddings no disponibles", exc_info=exc)
    return error_response(503, str(exc))


async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Error no controlado: %s", exc)
    return error_response(500, "Error interno del servidor")


def register_exception_handlers(app: FastAPI) -> None:
    app.add_exception_handler(StarletteHTTPException, http_exception_handler)
    app.add_exception_handler(RequestValidationError, validation_exception_handler)
    app.add_exception_handler(RateLimitExceeded, rate_limit_handler)
    app.add_exception_handler(BuscadorNoDisponibleError, buscador_handler)
    app.add_exception_handler(Exception, unhandled_exception_handler)
