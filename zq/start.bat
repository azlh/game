@echo off
title SanGuo Tactics - local server
cd /d "%~dp0"
set "PORT=8000"

rem Already listening? Just open the page, do not start a second server.
powershell -NoProfile -Command "try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',%PORT%);$c.Close();exit 0}catch{exit 1}"
if not errorlevel 1 (
  echo Server already running, opening browser...
  start "" "http://127.0.0.1:%PORT%/index.html?t=%RANDOM%%RANDOM%"
  exit /b 0
)

set "PY="
where python >nul 2>nul && set "PY=python"
if not defined PY where py >nul 2>nul && set "PY=py"
if not defined PY (
  echo [ERROR] Python not found. Install Python 3, or serve this folder with any static server.
  pause
  exit /b 1
)

echo Starting local server at http://127.0.0.1:%PORT%
echo A minimized window titled "zq-server" keeps it running; close that window to stop.
start "zq-server" /min cmd /c "%PY% tools\serve.py %PORT%"

rem Wait until the port is actually listening (max ~9s)
powershell -NoProfile -Command "for($i=0;$i -lt 30;$i++){try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',%PORT%);$c.Close();exit 0}catch{Start-Sleep -Milliseconds 300}};exit 1"
if errorlevel 1 (
  echo [ERROR] Server did not start. Port %PORT% may be in use, or Python cannot run.
  pause
  exit /b 1
)

start "" "http://127.0.0.1:%PORT%/index.html?t=%RANDOM%%RANDOM%"
exit /b 0