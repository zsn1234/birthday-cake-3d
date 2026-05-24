@echo off
chcp 65001 >nul
cd /d "%~dp0"
if exist "生日快乐-响木天音.exe" (
  start "" "生日快乐-响木天音.exe"
  exit /b 0
)
where py >nul 2>&1
if %errorlevel%==0 (set PY=py -3) else (set PY=python)
%PY% tools\launcher.py --page "friend1.html?standalone=1"
pause
