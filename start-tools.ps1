param(
  [switch]$Lan,
  [int]$HubPort = 8900,
  [int]$FaqPort = 8899,
  [int]$ConversationPort = 8910
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

$Root = $PSScriptRoot
$HostAddress = if ($Lan) { "0.0.0.0" } else { "127.0.0.1" }

function Test-PortListening {
  param([int]$Port)
  $listener = Get-NetTCPConnection -LocalPort $Port -ErrorAction SilentlyContinue |
    Where-Object State -eq Listen |
    Select-Object -First 1
  return [bool]$listener
}

function Start-Tool {
  param(
    [string]$Name,
    [string]$ScriptPath,
    [int]$Port
  )

  if (Test-PortListening -Port $Port) {
    Write-Host "$Name already running on port $Port"
    return
  }

  $arguments = @("-NoProfile", "-ExecutionPolicy", "Bypass", "-File", $ScriptPath, "-Port", $Port, "-Root", $Root)
  if ($Lan) {
    $arguments += "-Lan"
  }

  Start-Process -FilePath "powershell.exe" -ArgumentList $arguments -WorkingDirectory $Root -WindowStyle Hidden
  Write-Host "Started $Name on $HostAddress`:$Port"
}

Start-Tool -Name "FAQ 运营看板" -ScriptPath (Join-Path $Root "scripts\faq-ingest\start-web.ps1") -Port $FaqPort
Start-Tool -Name "客户对话分析" -ScriptPath (Join-Path $Root "scripts\conversation-analysis\start-web.ps1") -Port $ConversationPort
Start-Tool -Name "AI智绘工具平台" -ScriptPath (Join-Path $Root "scripts\tool-hub\start-web.ps1") -Port $HubPort

Start-Sleep -Seconds 2

Write-Host ""
Write-Host "工具平台：http://127.0.0.1:$HubPort/"
Write-Host "FAQ 运营看板：http://127.0.0.1:$FaqPort/board"
Write-Host "客户对话分析：http://127.0.0.1:$ConversationPort/"
