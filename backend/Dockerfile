FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# PyTorch CPU-only: evita ~3GB de paquetes CUDA innecesarios (no hay GPU en el contenedor)
RUN pip install --no-cache-dir torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu

COPY requirements-rag.txt .
RUN pip install --no-cache-dir -r requirements-rag.txt

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Usuario sin privilegios para ejecutar el servicio
RUN groupadd --system appuser && useradd --system --gid appuser --create-home appuser

COPY --chown=appuser:appuser . .

RUN mkdir -p /app/static/productos /app/storage/recetas /home/appuser/.cache/huggingface \
    && chown -R appuser:appuser /app /home/appuser/.cache

ENV HF_HOME=/home/appuser/.cache/huggingface

USER appuser

EXPOSE 8000

CMD ["uvicorn", "app.app:app", "--host", "0.0.0.0", "--port", "8000"]
