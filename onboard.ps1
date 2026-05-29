param(
  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$OpenClawArgs
)

$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Workspace = Join-Path $Root "state\workspace"
$Runner = Join-Path $Root "openclaw.ps1"

& powershell -ExecutionPolicy Bypass -File $Runner onboard --workspace $Workspace @OpenClawArgs
exit $LASTEXITCODE
