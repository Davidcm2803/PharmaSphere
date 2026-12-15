# Exporta tu BD local sin dependencias de postgres_fdw para subirla a Neon o Supabase sin perder datos.
# Salida: deploy_bundle/ (ignorado por Git)
$ErrorActionPreference = "Stop"

$outDir = Join-Path (Get-Location) "deploy_bundle"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$publicDump = Join-Path $outDir "cloud_public.sql"
$auditDump = Join-Path $outDir "cloud_audit_rows.sql"

Write-Host "1/2 Exportando esquema public de pharmasphere (tablas, datos y secuencias)..."
$rawPublic = docker exec pharmasphere_db pg_dump -U pharma_user -d pharmasphere -n public --no-owner --no-acl --clean --if-exists
# Quita los triggers FDW viejos del dump (se recrean apuntando a auditoria.bitacora local)
$cleanPublic = $rawPublic | Where-Object { $_ -notmatch 'auditoria\.registrar\(\)' }
[System.IO.File]::WriteAllLines($publicDump, $cleanPublic, [System.Text.UTF8Encoding]::new($false))

Write-Host "2/2 Exportando registros historicos de pharmasphere_auditoria.bitacora..."
$rawAudit = docker exec pharmasphere_db pg_dump -U pharma_user -d pharmasphere_auditoria --data-only --inserts -t public.bitacora
$cleanAudit = ($rawAudit -replace 'INSERT INTO public\.bitacora', 'INSERT INTO auditoria.bitacora') -replace 'public\.bitacora_id_seq', 'auditoria.bitacora_id_seq'
[System.IO.File]::WriteAllLines($auditDump, $cleanAudit, [System.Text.UTF8Encoding]::new($false))

Write-Host ""
Write-Host "Exportacion lista en: $outDir" -ForegroundColor Green
Get-ChildItem $outDir -Filter "cloud_*.sql" | Format-Table Name, @{n="KB";e={[math]::Round($_.Length/1KB,1)}}
Write-Host "Siguiente paso: importa directo a Neon/Supabase con:"
Write-Host '  .\deploy\cloud\import-to-cloud.ps1 -DatabaseUrl "postgresql://USER:PASS@HOST/DB?sslmode=require"'
