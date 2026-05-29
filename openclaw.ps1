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

& $Bin @OpenClawArgs
exit $LASTEXITCODE
