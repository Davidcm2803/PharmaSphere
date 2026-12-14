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


# usa redis dedicado si hay rate_limit_redis_url; si falla, cuenta en memoria
limiter = Limiter(
    key_func=_clave,
    storage_uri=settings.rate_limit_redis_url or settings.redis_url,
    storage_options={"socket_connect_timeout": 1, "socket_timeout": 1},
    key_prefix=f"{settings.cache_prefix}rl",
    in_memory_fallback_enabled=True,
    enabled=settings.rate_limit_enabled,
)
