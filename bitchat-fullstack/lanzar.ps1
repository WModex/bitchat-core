# Script para lanzar la aplicación BitChat Fullstack en Windows
# Ejecutar desde PowerShell: .\lanzar.ps1

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  BitChat Fullstack Launcher" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar si Node.js está instalado
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: Node.js no está instalado. Por favor instálalo desde https://nodejs.org/" -ForegroundColor Red
    exit 1
}

Write-Host "✓ Node.js detectado: $(node --version)" -ForegroundColor Green

# Verificar si npm está disponible
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: npm no está disponible." -ForegroundColor Red
    exit 1
}

Write-Host "✓ npm detectado: $(npm --version)" -ForegroundColor Green
Write-Host ""

# Directorio del script
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

# Función para instalar dependencias
function Install-Dependencies {
    param(
        [string]$Path,
        [string]$Name
    )
    
    if (Test-Path "$Path/package.json") {
        Write-Host "Instalando dependencias de $Name..." -ForegroundColor Yellow
        Set-Location $Path
        npm install --silent
        if ($LASTEXITCODE -ne 0) {
            Write-Host "ERROR al instalar dependencias de $Name" -ForegroundColor Red
            return $false
        }
        Write-Host "✓ Dependencias de $Name instaladas" -ForegroundColor Green
        Set-Location $ScriptDir
        return $true
    }
    return $true
}

# Instalar dependencias del root
Install-Dependencies -Path "$ScriptDir" -Name "root" | Out-Null

# Instalar dependencias del backend
Install-Dependencies -Path "$ScriptDir\backend" -Name "backend" | Out-Null

# Instalar dependencias del frontend
Install-Dependencies -Path "$ScriptDir\frontend" -Name "frontend" | Out-Null

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  Iniciando servicios..." -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Verificar archivo .env en backend
if (-not (Test-Path "$ScriptDir\backend\.env")) {
    Write-Host "Creando archivo .env por defecto en backend..." -ForegroundColor Yellow
    @"
PORT=3001
BLE_ADAPTER=default
ROLE=peripheral
ENCRYPTION_KEY=your-secret-key-here
"@ | Out-File -FilePath "$ScriptDir\backend\.env" -Encoding UTF8
    Write-Host "✓ Archivo .env creado en backend" -ForegroundColor Green
}

# Iniciar backend y frontend en procesos separados
Write-Host "Iniciando backend (Node.js + Express + BLE)..." -ForegroundColor Yellow
$BackendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ScriptDir\backend'; npm run dev" -PassThru

Start-Sleep -Seconds 2

Write-Host "Iniciando frontend (React)..." -ForegroundColor Yellow
$FrontendProcess = Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$ScriptDir\frontend'; npm run dev" -PassThru

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  ¡Aplicación iniciada correctamente!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "Backend: http://localhost:3001" -ForegroundColor Cyan
Write-Host "Frontend: http://localhost:5173 (puede variar)" -ForegroundColor Cyan
Write-Host ""
Write-Host "Para detener la aplicación, cierra las ventanas de PowerShell" -ForegroundColor Yellow
Write-Host "o presiona Ctrl+C en cada una de ellas." -ForegroundColor Yellow
Write-Host ""
Write-Host "PID Backend: $($BackendProcess.Id)" -ForegroundColor Gray
Write-Host "PID Frontend: $($FrontendProcess.Id)" -ForegroundColor Gray
Write-Host ""

# Esperar a que el usuario presione una tecla para limpiar procesos
Write-Host "Presiona cualquier tecla para detener todos los servicios..." -ForegroundColor Yellow
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Detener procesos
Write-Host "Deteniendo servicios..." -ForegroundColor Yellow
Stop-Process -Id $BackendProcess.Id -Force -ErrorAction SilentlyContinue
Stop-Process -Id $FrontendProcess.Id -Force -ErrorAction SilentlyContinue

Write-Host "✓ Servicios detenidos" -ForegroundColor Green
Write-Host "¡Hasta luego!" -ForegroundColor Cyan
