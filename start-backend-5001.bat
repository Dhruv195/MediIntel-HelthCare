@echo off
echo Killing existing Node.js processes...
taskkill /f /im node.exe >nul 2>&1
echo Waiting 2 seconds...
timeout /t 2 /nobreak >nul
echo Starting MediIntel Backend on port 5000...
cd backend
set PORT=5000
node server.js
pause
