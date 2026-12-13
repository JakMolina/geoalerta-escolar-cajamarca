# GeoAlerta Escolar Cajamarca — Lanzador Plan B Local (Sin Internet / Respaldo de Aula)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " GeoAlerta Escolar Cajamarca — Modo Plan B Local (Puerto 3000)" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

if (-not (Test-Path ".next\BUILD_ID")) {
  Write-Host "Compilando build de producción local..." -ForegroundColor Yellow
  npm run build
}

Write-Host "Iniciando servidor de producción en http://localhost:3000 ..." -ForegroundColor Green
Write-Host "(Capas SIG locales + rutas peatonales pre-verificadas en public/data/demo_routes.json)" -ForegroundColor Gray
Start-Process "http://localhost:3000"
npm run start -- -p 3000
