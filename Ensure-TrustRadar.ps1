# 앱(3000번)과 자동 수집기가 켜져 있는지 확인하고, 꺼진 것만 다시 켠다. 켜져 있는 것은 건드리지 않는다.
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot

$own = @(Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -and $_.CommandLine.Contains($PSScriptRoot) })
$worker = @($own | Where-Object { $_.CommandLine -match 'worker[\\/]main\.py' })
$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
$serverId = 0
if ($listener) {
  if ($own.ProcessId -notcontains $listener.OwningProcess) { throw '3000번 포트를 다른 프로그램이 쓰고 있습니다. 직접 확인해 주세요.' }
  $serverId = $listener.OwningProcess
}
$workerId = 0
if ($worker.Count) {
  # venv의 python은 같은 명령의 자식 프로세스를 하나 더 만든다. 부모 쪽을 기록한다.
  $workerId = ($worker | Where-Object { $worker.ProcessId -notcontains $_.ParentProcessId } | Select-Object -First 1).ProcessId
}

if (-not $serverId -and -not $workerId) {
  & (Join-Path $PSScriptRoot 'Start-TrustRadar.ps1')
  Write-Host '앱과 수집기가 꺼져 있어 새로 켰습니다.'
  return
}

if (-not $serverId) {
  $cli = Join-Path $PSScriptRoot 'node_modules\next\dist\bin\next'
  $serverId = (Start-Process -FilePath 'node' -ArgumentList "--use-system-ca `"$cli`" start --hostname 127.0.0.1 --port 3000" -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput 'data/server.log' -RedirectStandardError 'data/server-error.log' -PassThru).Id
  Write-Host '앱이 꺼져 있어 다시 켰습니다.'
} else { Write-Host '앱: 켜져 있음' }

if (-not $workerId) {
  $python = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
  $main = Join-Path $PSScriptRoot 'worker\main.py'
  $envFile = Join-Path $PSScriptRoot '.env.local'
  $workerId = (Start-Process -FilePath $python -ArgumentList "`"$main`" --env-file `"$envFile`"" -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput 'data/worker.log' -RedirectStandardError 'data/worker-error.log' -PassThru).Id
  Write-Host '수집기가 꺼져 있어 다시 켰습니다.'
} else {
  Write-Host '수집기: 켜져 있음'
  $log = Get-Item -LiteralPath 'data/worker-error.log' -ErrorAction SilentlyContinue
  if ($log -and ((Get-Date) - $log.LastWriteTime).TotalMinutes -gt 15) {
    Write-Host "주의: 수집기가 15분 넘게 기록을 남기지 않았습니다. 마지막 기록 $($log.LastWriteTime)"
  }
}

@{ server = $serverId; worker = $workerId; workspace = $PSScriptRoot } | ConvertTo-Json | Set-Content -LiteralPath 'data/processes.json' -Encoding utf8
