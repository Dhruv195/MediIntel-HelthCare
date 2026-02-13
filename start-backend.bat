@echo off
echo ========================================
echo    MediIntel Backend Startup Script
echo ========================================
echo.
echo [1/3] Stopping any existing Node.js processes...
taskkill /f /im node.exe 2>nul
if %errorlevel% equ 0 (
    echo ✅ Node.js processes stopped
) else (
    echo ℹ️ No Node.js processes were running
)
echo.
echo [2/3] Waiting for ports to be released...
timeout /t 3 /nobreak > nul
echo ✅ Ready to start
echo.
echo [3/3] Starting MediIntel Backend on port 5000...
cd backend
echo ⚡ Backend starting...
node server.js
