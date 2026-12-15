import logging
import math
import re
import unicodedata

from qdrant_client.models import FieldCondition, Filter, MatchValue

from app.core.config import settings
from app.rag import embeddings, vector_store

logger = logging.getLogger(__name__)

_STOPWORDS_ES = {
    "de", "la", "el", "en", "y", "a", "que", "los", "las", "un", "una", "unos", "unas",
    "por", "para", "con", "sin", "del", "al", "se", "es", "son", "ser", "fue", "como",
    "cual", "cuales", "donde", "cuando", "quien", "sobre", "su", "sus", "mi", "mis",
    "me", "te", "nos", "le", "les", "lo", "mas", "pero", "si", "no", "o", "u", "ya",
    "hay", "tiene", "tienen", "puede", "pueden", "quiero", "necesito", "hola", "favor",
}


class BuscadorNoDisponibleError(Exception):
    pass


def _normalizar(texto: str) -> str:
    sin_tildes = "".join(
        ch for ch in unicodedata.normalize("NFKD", texto.lower())
        if not unicodedata.combining(ch)
    )
    return sin_tildes


def _tokenizar(texto: str) -> list[str]:
    palabras = re.findall(r"[a-z0-9]{2,}", _normalizar(texto))
    filtradas = [p for p in palabras if p not in _STOPWORDS_ES]
    return filtradas or palabras


def _buscar_lexico_qdrant(
    nombre: str,
    texto: str,
    limite: int,
    filtro: Filter | None,
) -> list[dict]:
    terminos = _tokenizar(texto)
    if not terminos:
        return []

    puntos = vector_store.scroll_all(nombre, filtro=filtro)
    if not puntos:
        return []

    docs_tokens: list[tuple[dict, list[str], list[str]]] = []
    df: dict[str, int] = {}
    for p in puntos:
        payload = p.get("payload") or {}
        t_titulo = _tokenizar(str(payload.get("titulo", "")))
        t_texto = _tokenizar(str(payload.get("texto", "")))
        docs_tokens.append((p, t_titulo, t_texto))
        vistos = set(t_titulo) | set(t_texto)
        for tok in vistos:
            df[tok] = df.get(tok, 0) + 1

    n_docs = len(docs_tokens)
    puntuados: list[tuple[float, dict]] = []
    for p, t_titulo, t_texto in docs_tokens:
        if not t_titulo and not t_texto:
            continue
        score = 0.0
        for q in terminos:
            # coincidencia exacta o por raiz (prefijo >= 4 letras para singular/plural y verbos)
            raiz = q[:4] if len(q) >= 5 else q
            idf = math.log((n_docs + 1) / (df.get(q, 0) + 1)) + 1.0
            hits_titulo = sum(1 for t in t_titulo if t == q or (len(raiz) >= 4 and t.startswith(raiz)))
            hits_texto = sum(1 for t in t_texto if t == q or (len(raiz) >= 4 and t.startswith(raiz)))
            if hits_titulo or hits_texto:
                tf = (hits_titulo * 2.5) + min(hits_texto, 6)
                score += tf * idf

        if score > 0:
            # normaliza ligeramente por longitud del fragmento para evitar sesgo por chunks largos
            norm = score / (1.0 + math.log1p(len(t_texto) / 25.0))
            puntuados.append((norm, p))

    if not puntuados:
        return []

    puntuados.sort(key=lambda item: item[0], reverse=True)
    max_score = puntuados[0][0] or 1.0
    return [
        {
            "id": p["id"],
            "score": round(min(0.95, 0.45 + 0.50 * (s / max_score)), 4),
            "payload": p["payload"],
        }
        for s, p in puntuados[:limite]
    ]


def buscar(
    texto: str,
    limite: int = 3,
    coleccion: str | None = None,
    model_name: str | None = None,
    solo_publico: bool = False,
) -> list[dict]:
    try:
        nombre = coleccion or settings.rag_coleccion
        if not vector_store.collection_exists(nombre):
            return []

        filtro = None
        if solo_publico:
            # visible para clientes: fichas de producto, o documentos marcados como publicos
            filtro = Filter(
                should=[
                    FieldCondition(key="origen", match=MatchValue(value="producto")),
                    FieldCondition(key="publico", match=MatchValue(value=True)),
                ]
            )

        try:
            vector = embeddings.embed_query(texto, model_name=model_name)
            return vector_store.search(nombre, vector, limit=limite, filtro=filtro)
        except Exception as emb_exc:
            logger.warning(
                "Embeddings no disponibles (%s); usando busqueda lexica sobre Qdrant.",
                emb_exc,
            )
            return _buscar_lexico_qdrant(nombre, texto, limite, filtro)
    except Exception as exc:
        raise BuscadorNoDisponibleError(
            "El buscador de documentos no está disponible, intenta de nuevo en un momento"
        ) from exc
