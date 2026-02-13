@echo off
echo Starting MediIntel Production Environment...
echo.

REM Start MongoDB if not running
echo Checking MongoDB status...
tasklist /FI "IMAGENAME eq mongod.exe" 2>NUL | find /I /N "mongod.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo MongoDB is already running
) else (
    echo Starting MongoDB...
    net start MongoDB
    timeout /t 3
)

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
echo ===========================================
echo MediIntel is starting up...
echo Backend: http://localhost:5000
echo Frontend: http://localhost:3000
echo ===========================================
echo.
echo Press any key to continue...
pause
