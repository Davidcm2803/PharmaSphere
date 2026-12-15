#!/usr/bin/env bash
# Restaura en Oracle Cloud el respaldo completo exportado con deploy/export-db.ps1
# sin perder ni un dato de pharmasphere ni de pharmasphere_auditoria.
set -euo pipefail

BUNDLE_DIR="${1:-./deploy_bundle}"
DUMP_FILE="$BUNDLE_DIR/pharmasphere_completo.sql"
IMG_TAR="$BUNDLE_DIR/static_productos.tar.gz"
PG_USER="${POSTGRES_USER:-pharma_user}"

if [[ ! -f "$DUMP_FILE" ]]; then
  echo "Error: no existe $DUMP_FILE" >&2
  exit 1
fi

echo "1/4 Deteniendo backend temporalmente para restaurar BD sin conexiones activas..."
docker compose -f docker-compose.yaml -f docker-compose.prod.yaml stop backend web || true

echo "2/4 Restaurando roles, pharmasphere y pharmasphere_auditoria..."
# Quita BOM UTF-8 si vino de PowerShell y restaura contra la BD postgres
sed '1s/^\xEF\xBB\xBF//' "$DUMP_FILE" | docker exec -i pharmasphere_db psql -U "$PG_USER" -d postgres

if [[ -f "$IMG_TAR" ]]; then
  echo "3/4 Restaurando imagenes de productos..."
  docker compose -f docker-compose.yaml -f docker-compose.prod.yaml up -d backend
  docker cp "$IMG_TAR" pharmasphere_backend:/tmp/static_productos.tar.gz
  docker exec -u root pharmasphere_backend sh -c "tar -xzf /tmp/static_productos.tar.gz -C /app/static && chown -R appuser:appuser /app/static/productos && rm -f /tmp/static_productos.tar.gz"
fi

echo "4/4 Iniciando stack completo y verificando conteo de tablas..."
docker compose -f docker-compose.yaml -f docker-compose.prod.yaml up -d
docker exec pharmasphere_db psql -U "$PG_USER" -d pharmasphere -c "SELECT 'usuario' AS tabla, count(*) FROM usuario UNION ALL SELECT 'cliente', count(*) FROM cliente UNION ALL SELECT 'producto', count(*) FROM producto UNION ALL SELECT 'venta', count(*) FROM venta UNION ALL SELECT 'receta', count(*) FROM receta;"
docker exec pharmasphere_db psql -U "$PG_USER" -d pharmasphere_auditoria -c "SELECT 'bitacora' AS tabla, count(*) FROM bitacora;"
echo "Restauracion completada."
