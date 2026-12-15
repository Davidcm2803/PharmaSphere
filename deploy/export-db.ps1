# Exporta toda la BD local (pharmasphere + pharmasphere_auditoria + roles + triggers)
# y las imagenes de productos a deploy_bundle/ (ignorado por Git) para subirlo a Oracle Cloud.
$ErrorActionPreference = "Stop"

$outDir = Join-Path (Get-Location) "deploy_bundle"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$dumpPath = Join-Path $outDir "pharmasphere_completo.sql"
Write-Host "1/2 Exportando PostgreSQL completo (pg_dumpall)..."
docker exec pharmasphere_db pg_dumpall -U pharma_user --clean --if-exists | Set-Content -Encoding UTF8 $dumpPath

$imgTar = Join-Path $outDir "static_productos.tar.gz"
Write-Host "2/2 Empaquetando imagenes de backend/static/productos..."
tar -czf $imgTar -C backend/static productos

Write-Host ""
Write-Host "Listo en: $outDir" -ForegroundColor Green
Get-ChildItem $outDir | Format-Table Name, @{n="KB";e={[math]::Round($_.Length/1KB,1)}}
Write-Host "Siguiente paso: copiar a tu VM de Oracle con:"
Write-Host '  scp -i <tu-llave.key> -r deploy_bundle ubuntu@<IP_ORACLE>:~/PharmaSphere/'
