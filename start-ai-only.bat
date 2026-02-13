@echo off
echo 🤖 Starting AI Services Only (NLP + Vision)
echo ========================================
echo.

echo Stopping any existing AI containers...
docker stop mediintel-nlp mediintel-vision 2>nul
docker rm mediintel-nlp mediintel-vision 2>nul

echo.
echo Building and starting AI services...
docker-compose -f docker-compose-ai.yml up -d --build

echo.
echo Waiting for services to start...
timeout /t 5 /nobreak >nul

echo.
echo Checking service status...
docker ps --filter "name=mediintel-"

echo.
echo Testing NLP service...
curl -s http://localhost:8001/health

echo.
echo Testing Vision service...
curl -s http://localhost:8002/health

echo.
echo ✅ AI Services should now be running!
echo NLP Service: http://localhost:8001
echo Vision Service: http://localhost:8002
echo.
pause
