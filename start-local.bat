@echo off
echo 🏥 Starting MediIntel - Local Development Mode
echo ============================================
echo.

REM Check if MongoDB is installed
where mongod >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo MongoDB is not installed or not in PATH.
    echo Please install MongoDB from https://www.mongodb.com/try/download/community
    echo.
    echo After installing MongoDB, run this script again.
    pause
    exit /b
)

REM Start MongoDB (if not already running)
echo Starting MongoDB service...
net start MongoDB || (
    echo MongoDB service not found, attempting to start MongoDB directly...
    start "MongoDB" mongod --dbpath="%USERPROFILE%\data\db"
)

REM Initialize MongoDB with seed data
echo Initializing MongoDB with seed data...
cd backend
call npm install
node scripts/seed.js

REM Start backend server in a new window
echo Starting backend server...
start "MediIntel Backend" cmd /k "cd backend && npm start"

REM Wait for backend to initialize
echo Waiting for backend to initialize...
timeout /t 5 /nobreak >nul

REM Start NLP service in a new window
echo Starting NLP service...
start "MediIntel NLP Service" cmd /k "cd ai-services\nlp-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001"

REM Start Vision service in a new window
echo Starting Vision service...
start "MediIntel Vision Service" cmd /k "cd ai-services\vision-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8002"

REM Start frontend in the current window
echo Starting frontend...
cd frontend
call npm install
call npm start

pause
