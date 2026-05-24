@echo off
chcp 65001 >nul
title 生成生日蛋糕 exe（航海 + 运动）
cd /d "%~dp0"

echo.
echo  ========================================
echo    生成两个独立程序
echo    BirthdayCake-Sailor / BirthdayCake-Sporty
echo  ========================================
echo.

where py >nul 2>&1
if %errorlevel%==0 (set PY=py -3) else (set PY=python)

%PY% --version >nul 2>&1
if errorlevel 1 (
  echo 未找到 Python 3，请先安装并勾选 Add to PATH。
  pause
  exit /b 1
)

echo [1/4] 安装 PyInstaller…
%PY% -m pip install pyinstaller -q --disable-pip-version-check
if errorlevel 1 (
  echo pip 安装失败。
  pause
  exit /b 1
)

echo [2/4] 打包航海版…
%PY% -m PyInstaller "%~dp0tools\birthday-friend1.spec" --noconfirm --clean
if errorlevel 1 goto fail

echo [3/4] 打包运动版…
%PY% -m PyInstaller "%~dp0tools\birthday-friend2.spec" --noconfirm --clean
if errorlevel 1 goto fail

echo [4/4] 完成。输出目录：dist\
echo.
echo   dist\BirthdayCake-Sailor.exe
echo   dist\BirthdayCake-Sporty.exe
echo.
pause
exit /b 0

:fail
echo 打包失败。
pause
exit /b 1
