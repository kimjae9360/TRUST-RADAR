$ErrorActionPreference = 'Stop'
$taskPidFile = Join-Path $PSScriptRoot 'data/processes.json'
if (-not (Test-Path -LiteralPath $taskPidFile)) { Write-Host '런처가 기록한 프로세스가 없습니다.'; exit }
$taskProcesses = Get-Content -LiteralPath $taskPidFile -Raw -Encoding UTF8 | ConvertFrom-Json
if ($taskProcesses.workspace -ne $PSScriptRoot) { throw '다른 작업 공간의 프로세스 정보입니다.' }
foreach ($taskProcessId in @($taskProcesses.server, $taskProcesses.worker)) {
  if ($taskProcessId -le 0) { continue }
  $taskOwned = Get-CimInstance Win32_Process -Filter "ProcessId=$taskProcessId" -ErrorAction SilentlyContinue
  if ($taskOwned -and $taskOwned.CommandLine -and $taskOwned.CommandLine.Contains($PSScriptRoot)) { Stop-Process -Id $taskProcessId -ErrorAction SilentlyContinue }
}
Write-Host '이 런처가 시작한 TRUST RADAR 프로세스를 종료했습니다.'
