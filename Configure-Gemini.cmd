@echo off
cd /d "%~dp0"
".venv\Scripts\python.exe" server\configure_key.py
if errorlevel 1 (
  pause
  exit /b 1
)
powershell.exe -NoProfile -Command "$listener = Get-NetTCPConnection -LocalPort 8105 -State Listen -ErrorAction SilentlyContinue; if ($listener) { $process = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $listener[0].OwningProcess); if ($process.CommandLine -notmatch 'uvicorn server\.preview:app --port 8105$' -or (Get-Process -Id .ParentProcessId -ErrorAction SilentlyContinue).Path -ne (Resolve-Path '.venv\Scripts\python.exe').Path) { Write-Host 'Stop the existing preview and run Start-CreatorFlow.cmd.'; exit 1 }; Stop-Process -Id $process.ProcessId -ErrorAction Stop }"
if errorlevel 1 (
  pause
  exit /b 1
)
call Start-CreatorFlow.cmd
pause

