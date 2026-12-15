from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: str = "development"
    database_url: str
    secret_key: str
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60  # 1 hora por defecto
    qdrant_url: str = "http://qdrant:6333"
    qdrant_api_key: str = ""

    # CORS (lista separada por comas)
    cors_origins: str = "http://localhost:5173"

    # Cookie de sesión HttpOnly
    cookie_name: str = "ps_access_token"
    cookie_samesite: str = "lax"

    # modelo de embeddings (local por defecto; en cloud ligero usar EMBEDDING_API_URL)
    embedding_model: str = "intfloat/multilingual-e5-small"
    embedding_api_url: str = ""
    embedding_api_key: str = ""
    embedding_dimension: int = 384

    # RAG si se cambias el modelo cambia la dimension, hay que recrear la coleccion
    rag_coleccion: str = "pharmasphere_docs"
    rag_chunk_size: int = 800        # caracteres maximos por fragmento
    rag_chunk_overlap: int = 120     # caracteres que se repiten entre fragmentos
    rag_max_upload_mb: int = 5       # tamaño maximo de un archivo subido
    
    # Copilot (LLM)
    llm_api_key: str = ""
    llm_model: str = "openai/gpt-oss-20b"
    llm_base_url: str = "https://api.groq.com/openai/v1"
    llm_timeout_seg: int = 40
    copilot_max_rondas: int = 4      # max de rondas de preguntas
    copilot_max_historial: int = 6   # mensajes anteriores que se reenvian al modelo para contexto
    copilot_accion_ttl_seg: int = 300   # vida del token de confirmación
    copilot_max_ingreso: int = 10000    # max de unidades por ingreso

    # Recetas subidas por clientes (carpeta privada, fuera de /static)
    recetas_dir: str = "storage/recetas"
    receta_max_mb: int = 5

    # Firebase Admin (service account desde variables de entorno)
    firebase_project_id: str = ""
    firebase_client_email: str = ""
    firebase_private_key: str = ""

    # Redis (cache y rate limiting separados)
    redis_url: str = "redis://redis:6379/0"
    rate_limit_redis_url: str = ""
    cache_enabled: bool = True
    cache_prefix: str = "ps:"
    rate_limit_enabled: bool = True

    @field_validator("secret_key")
    @classmethod
    def validate_secret_key_length(cls, value: str) -> str:
        if len(value.strip()) < 32:
            raise ValueError(
                "SECRET_KEY debe tener al menos 32 caracteres (256 bits recomendados para HS256)"
            )
        return value


settings = Settings()