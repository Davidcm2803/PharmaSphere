import json
import logging
import time
from datetime import datetime, timezone

from app.middlewares.error_handler import error_response

logger = logging.getLogger("pharmasphere")

# Flujos que dejan una línea en el log
_PREFIJOS = ("/api/auth", "/api/sales", "/api/purchases", "/api/ai")


def configurar_logger() -> None:
    if logger.handlers:
        return
    handler = logging.StreamHandler()
    handler.setFormatter(logging.Formatter("%(message)s"))
    logger.addHandler(handler)
    logger.setLevel(logging.INFO)


class LoggingMiddleware:
    """Registra usuario, endpoint, duración y resultado. Convierte lo no controlado en un 500."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        inicio = time.perf_counter()
        estado = None

        async def enviar(mensaje):
            nonlocal estado
            if mensaje["type"] == "http.response.start":
                estado = mensaje["status"]
            await send(mensaje)

        try:
            await self.app(scope, receive, enviar)
        except Exception:
            logger.exception("Error no controlado en %s %s", scope["method"], scope["path"])
            if estado is not None:
                raise
            await error_response(500, "Error interno del servidor")(scope, receive, enviar)
        finally:
            if scope["method"] != "OPTIONS" and scope["path"].startswith(_PREFIJOS):
                self._registrar(scope, estado or 500, time.perf_counter() - inicio)

    def _registrar(self, scope, estado: int, segundos: float) -> None:
        state = scope.get("state", {})
        payload = state.get("token_payload") or {}
        linea = {
            "fecha": datetime.now(timezone.utc).isoformat(),
            "usuario": state.get("usuario_id") or payload.get("sub") or "anonimo",
            "endpoint": f"{scope['method']} {scope['path']}",
            "estado": estado,
            "duracion_ms": round(segundos * 1000, 1),
            "resultado": "exito" if estado < 400 else "fallo",
        }
        logger.info(json.dumps(linea, ensure_ascii=False))
