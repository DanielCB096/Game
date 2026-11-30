param(
  [switch]$SkipBridge,
  [switch]$SkipPlay,
  [switch]$NoCapture
)
# Arranca el LIVE completo: bridge + escena de Studio + Play + captura de OBS.
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path

if (-not $SkipBridge) {
  $listen = Get-NetTCPConnection -LocalPort 8787 -State Listen -ErrorAction SilentlyContinue
  if (-not $listen) {
    Write-Host "[live] arrancando bridge..."
    Start-Process -FilePath "node" -ArgumentList "bridge.js" -WorkingDirectory $here
    Start-Sleep -Seconds 2
  } else {
    Write-Host "[live] bridge ya escucha en 8787"
  }
}

# Detener cualquier Play anterior (si no estaba en Play, no pasa nada).
& powershell -ExecutionPolicy Bypass -File (Join-Path $here "_studio.ps1") -Keys ShiftF5 -Match Place1 | Out-Null
Start-Sleep -Seconds 3

# Instalar escena y scripts en el lugar editable.
& powershell -ExecutionPolicy Bypass -File (Join-Path $here "_runbar.ps1") -File (Join-Path $here "_install.lua")

if (-not $SkipPlay) {
  Start-Sleep -Seconds 2
  & powershell -ExecutionPolicy Bypass -File (Join-Path $here "_studio.ps1") -Keys F5 -Match Place1
  Start-Sleep -Seconds 12
}

if (-not $NoCapture) {
  & node (Join-Path $here "_vertical.cjs")
  Write-Host "[live] captura: $here\vertical-test.png"
}

$health = Invoke-RestMethod http://127.0.0.1:8787/health
Write-Host ("[live] tiktok={0} · events={1} · users={2}" -f $health.tiktok.state, $health.robloxEvents, $health.users)
