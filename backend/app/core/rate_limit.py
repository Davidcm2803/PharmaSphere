from fastapi import Request
from slowapi import Limiter
from slowapi.util import get_remote_address

from app.core.config import settings


# Por usuario si hay token; si no (login), por IP
def _clave(request: Request) -> str:
    payload = getattr(request.state, "token_payload", None)
    if payload and payload.get("sub"):
        return f"usuario:{payload['sub']}"
    return get_remote_address(request)


# Si Redis no responde, cuenta en memoria para no tumbar la API.
# Usa una instancia Redis dedicada (rate_limit_redis_url) si está configurada,
# para evitar que la evicción de caché afecte los contadores de rate limiting.
limiter = Limiter(
    key_func=_clave,
    storage_uri=settings.rate_limit_redis_url or settings.redis_url,
    storage_options={"socket_connect_timeout": 1, "socket_timeout": 1},
    key_prefix=f"{settings.cache_prefix}rl",
    in_memory_fallback_enabled=True,
    enabled=settings.rate_limit_enabled,
)
