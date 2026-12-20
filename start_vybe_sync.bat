@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
  echo Please run setup_vybe_sync.bat first.
  pause
  exit /b 1
)
echo Starting VYBE private music server on port 8765...
".venv\Scripts\python.exe" -m uvicorn server:app --host 127.0.0.1 --port 8765
pause
