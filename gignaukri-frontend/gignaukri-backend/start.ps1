# GigNaukri Backend Startup Script
# Run from the gignaukri-backend folder: .\start.ps1

$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$venvPython = Join-Path $scriptDir "venv\Scripts\python.exe"

if (-not (Test-Path $venvPython)) {
    Write-Host "ERROR: venv not found at $venvPython" -ForegroundColor Red
    Write-Host "Create it with: python -m venv venv && venv\Scripts\pip install -r requirements.txt"
    exit 1
}

Write-Host "Starting GigNaukri backend with venv Python..." -ForegroundColor Green
Write-Host "API will be available at http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host "Docs at http://127.0.0.1:8000/docs" -ForegroundColor Cyan
Write-Host ""

Set-Location $scriptDir
& $venvPython -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
