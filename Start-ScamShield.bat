@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
where node.exe >nul 2>&1
if errorlevel 1 goto tools
if /i "%~1"=="--check" goto check
where npm.cmd >nul 2>&1
if errorlevel 1 goto tools

set "START_API="
set "START_WEB="
rem Check both ports before starting either window. 0 = reuse, 2 = start.
node scripts\local-ready.cjs backend
if errorlevel 3 goto failed
if errorlevel 2 (set "START_API=yes") else if errorlevel 1 goto failed
node scripts\local-ready.cjs frontend
if errorlevel 3 goto failed
if errorlevel 2 (set "START_WEB=yes") else if errorlevel 1 goto failed

if defined START_API start "ScamShield - Backend" /D "backend" "%ComSpec%" /d /k "npm.cmd run dev"
if defined START_WEB start "ScamShield - Live frontend" /D "frontend" "%ComSpec%" /d /k "npm.cmd run dev -- --mode live"
echo Waiting up to 60 seconds for ScamShield and MongoDB...
node scripts\local-ready.cjs wait
if errorlevel 1 goto failed
echo Ready. Stop each development server with Ctrl+C in its own window.
start "" "http://localhost:5173"
popd
exit /b 0

:check
node scripts\local-ready.cjs check
set "RESULT=%errorlevel%"
popd
exit /b %RESULT%

:tools
echo Install Node.js 24.19 or newer with npm, then reopen this launcher.
:failed
echo Check the service windows and the troubleshooting section of README.md.
echo Stop only your own failed watchers with Ctrl+C before retrying.
popd
pause
exit /b 1
