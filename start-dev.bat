@echo off
setlocal EnableDelayedExpansion
title Academic Appeal Desk - Local Server (http://127.0.0.1:8000)
cd /d "%~dp0"

set "PY_EXE="

:: 1. Check standard per-user Python installs (avoids Microsoft Store stub)
for /d %%D in ("%LOCALAPPDATA%\Programs\Python\Python3*") do (
    if exist "%%~fD\python.exe" set "PY_EXE=%%~fD\python.exe"
)

:: 2. Check Windows Python Launcher (py.exe)
if not defined PY_EXE (
    for /f "delims=" %%P in ('where py 2^>nul') do (
        if not defined PY_EXE set "PY_EXE=%%~fP"
    )
)

:: 3. Check system-wide Python installs
if not defined PY_EXE (
    for /d %%D in ("C:\Python3*" "%ProgramFiles%\Python3*") do (
        if exist "%%~fD\python.exe" set "PY_EXE=%%~fD\python.exe"
    )
)

:: 4. Check PATH python (ignoring WindowsApps stub)
if not defined PY_EXE (
    for /f "delims=" %%P in ('where python 2^>nul') do (
        echo %%P | findstr /i "WindowsApps" >nul
        if !errorlevel! neq 0 (
            if not defined PY_EXE set "PY_EXE=%%~fP"
        )
    )
)

if defined PY_EXE (
    echo Starting Academic Appeal Desk using: !PY_EXE!
    "!PY_EXE!" "%~dp0dev-server.py" --port 8000 --open
    if !errorlevel! neq 0 (
        echo.
        echo Server exited with an error. Press any key to close...
        pause >nul
    )
    exit /b 0
)

:: 5. Fallback to PowerShell HTTP listener if Python is not installed
echo Python not found; launching PowerShell fallback server...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-dev.ps1" -Port 8000 -Open
pause
