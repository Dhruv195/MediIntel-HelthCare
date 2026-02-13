@echo off
echo =========================================
echo    MediIntel - Clean Production Start
echo =========================================
echo.

REM Kill any existing processes
echo Cleaning up existing processes...
taskkill /F /IM node.exe 2>nul
taskkill /F /IM nodemon.exe 2>nul
timeout /t 2

REM Start Backend
echo Starting Backend Server...
cd backend
start "MediIntel Backend" cmd /k "node server.js"
timeout /t 5

REM Start Frontend
echo Starting Frontend...
cd ../frontend
start "MediIntel Frontend" cmd /k "npm start"

echo.
echo =========================================
echo MediIntel is starting up...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo =========================================
echo.
echo All processes started successfully!
echo You can now close this window.
pause
