import math
from functools import lru_cache
from typing import TYPE_CHECKING

import httpx

from app.core.config import settings

if TYPE_CHECKING:
    from sentence_transformers import SentenceTransformer


# los modelos e5 necesitan un prefijo delante de cada texto
def _usa_prefijo_e5(model_name: str) -> bool:
    return "e5" in model_name.lower()


def _l2_normalize(vec: list[float]) -> list[float]:
    norm = math.sqrt(sum(v * v for v in vec))
    return [v / norm for v in vec] if norm > 0 else vec


def _embed_via_api(texts: list[str], model_name: str) -> list[list[float]]:
    url = settings.embedding_api_url.strip()
    headers = {"Content-Type": "application/json"}
    if settings.embedding_api_key:
        headers["Authorization"] = f"Bearer {settings.embedding_api_key}"

    is_hf = "huggingface.co" in url
    payload = (
        {"inputs": texts, "options": {"wait_for_model": True}}
        if is_hf
        else {"model": model_name, "input": texts}
    )

    with httpx.Client(timeout=30.0) as client:
        resp = client.post(url, json=payload, headers=headers)
        resp.raise_for_status()
        data = resp.json()

    if isinstance(data, dict) and "data" in data:
        items = sorted(data["data"], key=lambda x: x.get("index", 0))
        raw = [item["embedding"] for item in items]
    elif isinstance(data, list) and data and isinstance(data[0], list):
        raw = data
    elif isinstance(data, list) and data and isinstance(data[0], (int, float)):
        raw = [data]
    else:
        raise RuntimeError("Formato inesperado en la respuesta de embeddings API")

    return [_l2_normalize([float(x) for x in vec]) for vec in raw]


# el modelo se carga una sola vez por nombre y queda en memoria
@lru_cache(maxsize=4)
def _cargar(model_name: str) -> "SentenceTransformer":
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(model_name, device="cpu")


# si no se pasa nombre se usa el que esta en la config
def get_model(model_name: str | None = None) -> "SentenceTransformer":
    return _cargar(model_name or settings.embedding_model)


def get_dimension(model_name: str | None = None) -> int:
    if settings.embedding_api_url.strip():
        return settings.embedding_dimension
    return get_model(model_name).get_sentence_embedding_dimension()


# kind es passage para documentos y query para preguntas
def embed_texts(
    texts: list[str],
    kind: str = "passage",
    model_name: str | None = None,
) -> list[list[float]]:
    name = model_name or settings.embedding_model
    if _usa_prefijo_e5(name):
        texts = [f"{kind}: {t}" for t in texts]

    if settings.embedding_api_url.strip():
        return _embed_via_api(texts, name)

    # vectores normalizados asi el producto punto es el coseno
    vectors = get_model(name).encode(
        texts, normalize_embeddings=True, show_progress_bar=False
    )
    return vectors.tolist()


def embed_query(text: str, model_name: str | None = None) -> list[float]:
    return embed_texts([text], kind="query", model_name=model_name)[0]
