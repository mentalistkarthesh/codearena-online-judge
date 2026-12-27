@echo off
echo Starting CodeArena Backend Server on http://localhost:3001...
start "CodeArena Backend" cmd /k "cd /d "%~dp0server" && node index.js"

timeout /t 2 /nobreak >nul

echo Starting CodeArena Frontend Dev Server on http://localhost:5173...
start "CodeArena Frontend" cmd /k "cd /d "%~dp0" && npm run dev"

echo.
echo ========================================================
echo CodeArena is starting up!
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:3001
echo ========================================================
