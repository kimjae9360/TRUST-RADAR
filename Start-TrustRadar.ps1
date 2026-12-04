$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath $PSScriptRoot
if (-not (Test-Path -LiteralPath '.env.local')) { Copy-Item -LiteralPath '.env.example' -Destination '.env.local' }
if (-not (Test-Path -LiteralPath 'node_modules/next/dist/bin/next')) { throw '먼저 npm ci를 실행하세요.' }
if (-not (Test-Path -LiteralPath '.venv/Scripts/python.exe')) { throw 'README에 따라 Python 환경을 먼저 설치하세요.' }
if (Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue) { throw '포트 3000이 이미 사용 중입니다. 기존 TRUST RADAR 실행 상태를 확인하세요.' }
node scripts/local-secret.mjs
if (-not (Test-Path -LiteralPath '.next/BUILD_ID')) { npm.cmd run build; if ($LASTEXITCODE -ne 0) { throw '프로덕션 빌드 실패' } }
New-Item -ItemType Directory -Path 'data' -Force | Out-Null
$taskNodeCli = Join-Path $PSScriptRoot 'node_modules/next/dist/bin/next'
$taskPython = Join-Path $PSScriptRoot '.venv/Scripts/python.exe'
$taskWorkerFile = Join-Path $PSScriptRoot 'worker/main.py'
$taskEnvFile = Join-Path $PSScriptRoot '.env.local'
$taskServer = Start-Process -FilePath 'node' -ArgumentList "--use-system-ca `"$taskNodeCli`" start --hostname 127.0.0.1 --port 3000" -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput 'data/server.log' -RedirectStandardError 'data/server-error.log' -PassThru
$taskWorker = Start-Process -FilePath $taskPython -ArgumentList "`"$taskWorkerFile`" --env-file `"$taskEnvFile`"" -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardOutput 'data/worker.log' -RedirectStandardError 'data/worker-error.log' -PassThru
@{ server = $taskServer.Id; worker = $taskWorker.Id; workspace = $PSScriptRoot } | ConvertTo-Json | Set-Content -LiteralPath 'data/processes.json' -Encoding utf8
Write-Host 'TRUST RADAR 실행: http://127.0.0.1:3000 · 수집 워커 5분 주기 · PC 절전 시 중단됩니다.'
