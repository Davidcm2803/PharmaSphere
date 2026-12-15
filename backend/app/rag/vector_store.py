import uuid
from functools import lru_cache

from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    FieldCondition,
    Filter,
    FilterSelector,
    MatchValue,
    PayloadSchemaType,
    PointStruct,
    VectorParams,
)

from app.core.config import settings

_NAMESPACE = uuid.uuid5(uuid.NAMESPACE_DNS, "pharmasphere.rag")


# un solo cliente para todo el backend
@lru_cache(maxsize=1)
def get_client() -> QdrantClient:
    return QdrantClient(
        url=settings.qdrant_url,
        api_key=settings.qdrant_api_key or None,
        timeout=5,
    )


# qdrant solo acepta enteros o uuid: la misma clave siempre da el mismo id,
# asi reindexar sobrescribe en vez de duplicar
def punto_id(clave: str) -> str:
    return str(uuid.uuid5(_NAMESPACE, clave))


def collection_exists(name: str) -> bool:
    return get_client().collection_exists(name)


_PAYLOAD_INDEXES = (
    ("id_documento", PayloadSchemaType.INTEGER),
    ("origen", PayloadSchemaType.KEYWORD),
    ("publico", PayloadSchemaType.BOOL),
)


# crea la coleccion si no existe y asegura indices de payload (requeridos por Qdrant Cloud)
def ensure_collection(name: str, dim: int, recreate: bool = False) -> None:
    client = get_client()
    exists = client.collection_exists(name)
    if exists and recreate:
        client.delete_collection(name)
        exists = False
    if not exists:
        client.create_collection(
            collection_name=name,
            vectors_config=VectorParams(size=dim, distance=Distance.COSINE),
        )
        for field_name, schema_type in _PAYLOAD_INDEXES:
            client.create_payload_index(
                collection_name=name,
                field_name=field_name,
                field_schema=schema_type,
            )


# cada punto es un dict con id vector y payload
def upsert(name: str, points: list[dict]) -> None:
    get_client().upsert(
        collection_name=name,
        points=[
            PointStruct(id=p["id"], vector=p["vector"], payload=p.get("payload", {}))
            for p in points
        ],
    )


# devuelve los puntos mas parecidos con su score
def search(
    name: str,
    vector: list[float],
    limit: int = 3,
    filtro: "Filter | None" = None,
) -> list[dict]:
    res = get_client().query_points(
        collection_name=name, query=vector, limit=limit, with_payload=True, query_filter=filtro
    )
    return [{"id": r.id, "score": r.score, "payload": r.payload} for r in res.points]


# devuelve payloads de la coleccion respetando el filtro (usado por fallback lexico)
def scroll_all(
    name: str,
    filtro: "Filter | None" = None,
    limit: int = 256,
) -> list[dict]:
    points, _ = get_client().scroll(
        collection_name=name,
        scroll_filter=filtro,
        limit=limit,
        with_payload=True,
        with_vectors=False,
    )
    return [{"id": p.id, "payload": p.payload or {}} for p in points]


# borra todos los puntos cuyo payload[clave] == valor
def delete_by_payload(name: str, clave: str, valor) -> None:
    get_client().delete(
        collection_name=name,
        points_selector=FilterSelector(
            filter=Filter(
                must=[FieldCondition(key=clave, match=MatchValue(value=valor))]
            )
        ),
    )


# borra los vectores de un documento (antes de reindexarlo o al fallar)
def delete_by_documento(name: str, id_documento: int) -> None:
    delete_by_payload(name, "id_documento", id_documento)


def delete_collection(name: str) -> None:
    client = get_client()
    if client.collection_exists(name):
        client.delete_collection(name)