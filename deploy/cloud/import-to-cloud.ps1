# Importa deploy_bundle/cloud_public.sql + auditoria + registros historicos directo a Neon o Supabase.
# Usa el psql dentro de tu contenedor Docker local (no necesitas instalar psql en Windows).
param(
    [Parameter(Mandatory = $true)]
    [string]$DatabaseUrl
)

$ErrorActionPreference = "Stop"

$publicDump = Join-Path (Get-Location) "deploy_bundle\cloud_public.sql"
$auditSchema = Join-Path (Get-Location) "deploy\cloud\setup-audit-schema.sql"
$auditRows = Join-Path (Get-Location) "deploy_bundle\cloud_audit_rows.sql"

if (-not (Test-Path $publicDump)) {
    throw "No se encontro $publicDump. Ejecuta primero .\deploy\cloud\export-for-cloud.ps1"
}

Write-Host "1/4 Subiendo esquema public y todos los datos a la BD en la nube..."
Get-Content -Raw -Encoding UTF8 $publicDump | docker exec -i pharmasphere_db psql "$DatabaseUrl" -v ON_ERROR_STOP=1

Write-Host "2/4 Creando esquema auditoria.bitacora y triggers..."
Get-Content -Raw -Encoding UTF8 $auditSchema | docker exec -i pharmasphere_db psql "$DatabaseUrl" -v ON_ERROR_STOP=1

if (Test-Path $auditRows) {
    Write-Host "3/4 Importando registros historicos de bitacora..."
    Get-Content -Raw -Encoding UTF8 $auditRows | docker exec -i pharmasphere_db psql "$DatabaseUrl" -v ON_ERROR_STOP=1
    docker exec pharmasphere_db psql "$DatabaseUrl" -c "SELECT setval(pg_get_serial_sequence('auditoria.bitacora', 'id'), COALESCE((SELECT MAX(id) FROM auditoria.bitacora), 1));"
}

Write-Host "4/4 Verificando conteo de registros en la nube..." -ForegroundColor Green
docker exec pharmasphere_db psql "$DatabaseUrl" -c "ALTER DATABASE current_database SET search_path TO public;" 2>$null
docker exec pharmasphere_db psql "$DatabaseUrl" -c "SET search_path TO public; SELECT 'usuario' AS tabla, count(*) FROM public.usuario UNION ALL SELECT 'cliente', count(*) FROM public.cliente UNION ALL SELECT 'producto', count(*) FROM public.producto UNION ALL SELECT 'venta', count(*) FROM public.venta UNION ALL SELECT 'receta', count(*) FROM public.receta UNION ALL SELECT 'bitacora', count(*) FROM auditoria.bitacora;"
