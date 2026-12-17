@echo off
setlocal EnableDelayedExpansion
title Academic Appeal Desk - Push Production Changes to GitHub & Vercel
cd /d "%~dp0"

set "GIT_EXE="

:: 1. Check PATH for git.exe
for /f "delims=" %%G in ('where git 2^>nul') do (
    if not defined GIT_EXE set "GIT_EXE=%%~fG"
)

:: 2. Check standard Git for Windows install paths
if not defined GIT_EXE (
    if exist "%ProgramFiles%\Git\cmd\git.exe" set "GIT_EXE=%ProgramFiles%\Git\cmd\git.exe"
)
if not defined GIT_EXE (
    if exist "%ProgramFiles(x86)%\Git\cmd\git.exe" set "GIT_EXE=%ProgramFiles(x86)%\Git\cmd\git.exe"
)
if not defined GIT_EXE (
    if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "GIT_EXE=%LOCALAPPDATA%\Programs\Git\cmd\git.exe"
)

if not defined GIT_EXE (
    echo ERROR: Git was not found on this machine.
    echo Please run git add / commit / push from GitHub Desktop or VS Code Source Control.
    echo.
    pause
    exit /b 1
)

echo ====================================================================
echo Academic Appeal Desk - Git Stage, Commit, and Push (origin/main)
echo Using Git: !GIT_EXE!
echo ====================================================================
echo.

echo [1/4] Checking modified files...
"!GIT_EXE!" status --short
echo.

echo [2/4] Staging production files (.env and local data remain excluded)...
"!GIT_EXE!" add -A
"!GIT_EXE!" reset -q -- .env .env.local 2>nul
if !errorlevel! neq 0 (
    :: Ignore reset exit code when .env was never tracked
    ver >nul
)

set "COMMIT_MSG=Production launch: authentic Wits photo storyboard, Google OAuth, xneelo email, and upload checklist"
if not "%~1"=="" set "COMMIT_MSG=%~1"

echo [3/4] Committing changes...
"!GIT_EXE!" commit -m "!COMMIT_MSG!"
echo.

echo [4/4] Pushing to GitHub (https://github.com/SibusisoNgele/appealdesk-web.git -> main)...
"!GIT_EXE!" push origin main
if !errorlevel! neq 0 (
    echo.
    echo Push failed. Check your internet connection or GitHub sign-in, then run push-live.bat again.
    pause
    exit /b 1
)

echo.
echo ====================================================================
echo SUCCESS: Pushed to GitHub (origin/main).
echo Vercel is now deploying live to https://www.appealdesk.co.za
echo ====================================================================
echo.
pause
