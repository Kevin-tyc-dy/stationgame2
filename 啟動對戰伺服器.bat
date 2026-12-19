@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
title 小小站務員　對戰伺服器
rem 小小站務員的區網對戰伺服器，需要 Python 3.9 以上。只要分享單機版，請用「啟動教室分享.bat」。
py -3 -c "import sys;sys.exit(sys.version_info < (3,9))" >nul 2>nul
if errorlevel 1 (
    echo 小小站務員：對戰伺服器需要 Python 3.9 以上。
    echo 請先安裝 Python，或改用「啟動教室分享.bat」分享單機版。
    pause
    exit /b 1
)
py -3 -X utf8 lan_server.py
if errorlevel 1 pause
endlocal
