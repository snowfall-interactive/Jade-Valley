@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download the LTS version from https://nodejs.org
  echo then double-click this file again.
  pause
  exit /b
)
node server.js
pause
