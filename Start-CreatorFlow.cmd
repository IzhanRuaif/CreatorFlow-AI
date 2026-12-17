@echo off
cd /d "%~dp0"
.venv\Scripts\python.exe -m alembic upgrade head || exit /b 1
.venv\Scripts\python.exe -m uvicorn server.preview:app --port 8105
