@echo off
echo Starting MediIntel Development Servers...

echo.
echo Starting Backend Server...
cd backend
start "MediIntel Backend" cmd /k "node server.js"

echo.
echo Waiting 5 seconds for backend to start...
timeout /t 5 /nobreak > nul

echo.
echo Starting Frontend Server...
cd ..\frontend
start "MediIntel Frontend" cmd /k "npm start"

echo.
echo Both servers are starting in separate windows.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo.
echo Press any key to exit this script...
pause > nul
