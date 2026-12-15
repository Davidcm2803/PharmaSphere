FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# PyTorch CPU-only (extra-index-url soporta tanto x86_64 como ARM64)
RUN pip install --no-cache-dir torch==2.5.1 --extra-index-url https://download.pytorch.org/whl/cpu

COPY requirements-rag.txt .
RUN pip install --no-cache-dir -r requirements-rag.txt

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Usuario sin privilegios con UID 1000 (compatible con Docker local y Hugging Face Spaces)
RUN groupadd --system --gid 1000 appuser \
    && useradd --system --uid 1000 --gid appuser --create-home appuser

COPY --chown=appuser:appuser . .

RUN mkdir -p /app/static/productos /app/storage/recetas /home/appuser/.cache/huggingface \
    && chown -R appuser:appuser /app /home/appuser/.cache

ENV HF_HOME=/home/appuser/.cache/huggingface
ENV PORT=8000

USER appuser

EXPOSE 8000 7860

CMD ["sh", "-c", "exec uvicorn app.app:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips=*"]
