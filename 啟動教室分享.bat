@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
py -3 -c "import sys;sys.exit(sys.version_info < (3,9))" >nul 2>nul
if not errorlevel 1 (
    py -3 -X utf8 lan_server.py --share
) else (
    powershell.exe -NoProfile -File "%~dp0share-game.ps1"
)
if errorlevel 1 pause
endlocal
