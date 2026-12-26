@echo off
setlocal
title SanGuo Tactics - local server
cd /d "%~dp0"
set "PORT=8000"

rem ---- 1) server already up? then just open the page -------------------
powershell -NoProfile -Command "try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',%PORT%);$c.Close();exit 0}catch{exit 1}"
if not errorlevel 1 (
  echo [ok] Server already running on port %PORT%, opening browser...
  start "" "http://127.0.0.1:%PORT%/index.html?t=%RANDOM%%RANDOM%"
  exit /b 0
)

rem ---- 2) pick a python that really runs -------------------------------
rem The Microsoft Store alias python.exe answers "where python" but exits
rem with 9009, so every candidate is test-run before being accepted.
set "PYEXE="
set "PYARG="
call :probe py -3
call :probe python
call :probe python3
call :probe "%LOCALAPPDATA%\Programs\Python\Python310\python.exe"

if not defined PYEXE (
  echo [ERROR] No working Python 3 found on this machine.
  echo.
  echo   Do NOT double-click index.html: this project loads ES modules,
  echo   and browsers block module loading from file:// - the page will
  echo   stay blank. It has to be served over http.
  echo.
  echo   Install Python 3 from https://www.python.org/downloads/
  echo   ^(tick "Add python.exe to PATH"^), then run this file again.
  pause
  exit /b 1
)

echo [ok] Using Python: %PYEXE% %PYARG%
echo Starting local server at http://127.0.0.1:%PORT%
echo A minimized window titled "zq-server" keeps it running; close it to stop.
start "zq-server" /min cmd /c ""%PYEXE%" %PYARG% tools\serve.py %PORT%"

rem ---- 3) wait until the port is really listening (max ~9s) ------------
powershell -NoProfile -Command "for($i=0;$i -lt 30;$i++){try{$c=New-Object Net.Sockets.TcpClient;$c.Connect('127.0.0.1',%PORT%);$c.Close();exit 0}catch{Start-Sleep -Milliseconds 300}};exit 1"
if errorlevel 1 (
  echo [ERROR] Server did not start. Port %PORT% is probably taken by
  echo         another program. Try another port:
  echo             python tools\serve.py 8080
  pause
  exit /b 1
)

start "" "http://127.0.0.1:%PORT%/index.html?t=%RANDOM%%RANDOM%"
exit /b 0

:probe
if defined PYEXE exit /b 0
if "%~2"=="" (
  "%~1" -c "import sys" >nul 2>nul
) else (
  "%~1" %~2 -c "import sys" >nul 2>nul
)
if errorlevel 1 exit /b 0
set "PYEXE=%~1"
set "PYARG=%~2"
exit /b 0
