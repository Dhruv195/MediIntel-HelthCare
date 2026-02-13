@echo off
echo 🏥 Starting MediIntel - Hybrid Mode
echo =====================================
echo Frontend + Backend: Local
echo AI Services: Docker
echo Database: Local MongoDB
echo.

REM Check if MongoDB is running
sc query MongoDB | find "RUNNING" >nul
if %ERRORLEVEL% NEQ 0 (
    echo Starting MongoDB service...
    net start MongoDB
    if %ERRORLEVEL% NEQ 0 (
        echo ❌ MongoDB service not found. Please install MongoDB locally.
        echo Visit: https://www.mongodb.com/try/download/community
        pause
        exit /b
    )
)

echo ✅ MongoDB is running

REM Start AI services with Docker
echo Starting AI services (NLP + Vision) with Docker...
docker-compose -f docker-compose-ai.yml up -d --build

if %ERRORLEVEL% NEQ 0 (
    echo ❌ Failed to start AI services. Make sure Docker is running.
    pause
    exit /b
)

echo ✅ AI services started

REM Wait for AI services to be ready
echo Waiting for AI services to initialize...
timeout /t 10 /nobreak >nul

REM Start backend in new window
echo Starting backend server...
start "MediIntel Backend" cmd /k "cd backend && npm install && npm start"

REM Wait for backend to start
echo Waiting for backend to initialize...
timeout /t 5 /nobreak >nul

REM Start frontend in new window
echo Starting frontend...
start "MediIntel Frontend" cmd /k "cd frontend && npm install && npm start"

echo.
echo 🚀 MediIntel Hybrid Mode Started!
echo =====================================
echo Frontend: http://localhost:3000
echo Backend: http://localhost:5000
echo NLP Service: http://localhost:8001/docs
echo Vision Service: http://localhost:8002/docs
echo MongoDB: localhost:27017
echo.
echo To stop AI services: docker-compose -f docker-compose-ai.yml down
echo.
pause
