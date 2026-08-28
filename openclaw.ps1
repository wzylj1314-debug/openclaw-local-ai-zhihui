param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$OpenClawArgs
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$StateDir = Join-Path $Root "state"
$ConfigPath = Join-Path $StateDir "openclaw.json"
$Bin = Join-Path $Root "node_modules\.bin\openclaw.cmd"

New-Item -ItemType Directory -Force -Path $StateDir | Out-Null

$env:OPENCLAW_STATE_DIR = $StateDir
$env:OPENCLAW_CONFIG_PATH = $ConfigPath

$ProxyUrl = $env:OPENCLAW_PROXY_URL
if ($ProxyUrl) {
  if (-not $env:HTTP_PROXY) { $env:HTTP_PROXY = $ProxyUrl }
  if (-not $env:HTTPS_PROXY) { $env:HTTPS_PROXY = $ProxyUrl }
  if (-not $env:ALL_PROXY) { $env:ALL_PROXY = $ProxyUrl }
  if (-not $env:NO_PROXY) { $env:NO_PROXY = "localhost,127.0.0.1,::1" }
}

& $Bin @OpenClawArgs
exit $LASTEXITCODE
