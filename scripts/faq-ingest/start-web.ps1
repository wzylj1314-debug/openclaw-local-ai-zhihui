param(
  [switch]$Lan,
  [int]$Port = 8899,
  [string]$Root = (Resolve-Path (Join-Path $PSScriptRoot "..\.."))
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$HostAddress = if ($Lan) { "0.0.0.0" } else { "127.0.0.1" }
$Python = Join-Path $Root "scripts\faq-ingest\venv\Scripts\python.exe"
if (-not (Test-Path $Python)) {
  $Python = "python"
}

Write-Host "Starting FAQ workbench on $HostAddress`:$Port"
if ($Lan) {
  $ips = Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike "127.*" -and $_.PrefixOrigin -ne "WellKnown" } |
    Select-Object -ExpandProperty IPAddress
  foreach ($ip in $ips) {
    Write-Host "LAN URL: http://$ip`:$Port/"
    Write-Host "Board:   http://$ip`:$Port/board"
  }
  Write-Host "Warning: LAN mode exposes screenshot drafts to devices on the same network."
} else {
  Write-Host "Local URL: http://127.0.0.1:$Port/"
  Write-Host "Board:     http://127.0.0.1:$Port/board"
}

& $Python -m uvicorn app:app --app-dir (Join-Path $Root "scripts\faq-ingest\web") --host $HostAddress --port $Port
