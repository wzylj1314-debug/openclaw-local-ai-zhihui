$ErrorActionPreference = 'SilentlyContinue'

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$Node = if ($env:OPENCLAW_NODE_PATH) { $env:OPENCLAW_NODE_PATH } else { 'node.exe' }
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

$ProxyUrl = $env:OPENCLAW_PROXY_URL
if ($ProxyUrl) {
  if (-not $env:HTTP_PROXY) { $env:HTTP_PROXY = $ProxyUrl }
  if (-not $env:HTTPS_PROXY) { $env:HTTPS_PROXY = $ProxyUrl }
  if (-not $env:ALL_PROXY) { $env:ALL_PROXY = $ProxyUrl }
  if (-not $env:NO_PROXY) { $env:NO_PROXY = 'localhost,127.0.0.1,::1' }
}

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
