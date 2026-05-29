$ErrorActionPreference = 'SilentlyContinue'

$Root = 'F:\AI智绘客服机器人\openclaw-local'
$Node = 'E:\node\node.exe'
$OpenClaw = Join-Path $Root 'node_modules\openclaw\dist\index.js'
$StateDir = Join-Path $Root 'state'
$ConfigPath = Join-Path $StateDir 'openclaw.json'
$Port = 18789
$OutLog = Join-Path $Root 'gateway-run.out.log'
$ErrLog = Join-Path $Root 'gateway-run.err.log'
$WatchdogLog = Join-Path $Root 'gateway-watchdog.log'

function Write-WatchdogLog {
  param([string]$Message)
  $timestamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
  Add-Content -Path $WatchdogLog -Value "[$timestamp] $Message"
}

$listening = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($listening) {
  exit 0
}

Write-WatchdogLog "Gateway port $Port is not listening, restarting."

$connections = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue
$procIds = @($connections | Select-Object -ExpandProperty OwningProcess -Unique)
foreach ($procId in $procIds) {
  if ($procId -and $procId -ne 0) {
    Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
  }
}

$env:OPENCLAW_STATE_DIR = $StateDir
$env:OPENCLAW_CONFIG_PATH = $ConfigPath
$env:OPENCLAW_GATEWAY_PORT = "$Port"

Start-Process `
  -FilePath $Node `
  -ArgumentList @($OpenClaw, 'gateway', 'run', '--force', '--port', "$Port") `
  -WorkingDirectory $Root `
  -WindowStyle Hidden `
  -RedirectStandardOutput $OutLog `
  -RedirectStandardError $ErrLog

Start-Sleep -Seconds 5
$listeningAfterRestart = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue
if ($listeningAfterRestart) {
  Write-WatchdogLog "Gateway restarted successfully."
  exit 0
}

Write-WatchdogLog "Gateway restart attempted, but port $Port is still not listening."
exit 1
