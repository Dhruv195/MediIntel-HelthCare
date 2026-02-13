#!/bin/bash

echo "🏥 Starting MediIntel - Hybrid Mode"
echo "====================================="
echo "Frontend + Backend: Local"
echo "AI Services: Docker"
echo "Database: Local MongoDB"
echo

# Check if MongoDB is running
if ! pgrep mongod > /dev/null; then
    echo "Starting MongoDB..."
    # Try different ways to start MongoDB depending on the system
    if command -v brew &> /dev/null; then
        # macOS with Homebrew
        brew services start mongodb-community || mongod --config /usr/local/etc/mongod.conf --fork
    elif command -v systemctl &> /dev/null; then
        # Linux with systemd
        sudo systemctl start mongod
    else
        # Manual start
        mongod --dbpath ~/data/db --fork --logpath ~/data/db/mongod.log
    fi
    
    if [ $? -ne 0 ]; then
        echo "❌ Failed to start MongoDB. Please install MongoDB locally."
        echo "Visit: https://www.mongodb.com/try/download/community"
        exit 1
    fi
fi

echo "✅ MongoDB is running"

# Start AI services with Docker
echo "Starting AI services (NLP + Vision) with Docker..."
docker-compose -f docker-compose-ai.yml up -d --build

if [ $? -ne 0 ]; then
    echo "❌ Failed to start AI services. Make sure Docker is running."
    exit 1
fi

echo "✅ AI services started"

# Wait for AI services to be ready
echo "Waiting for AI services to initialize..."
sleep 10

# Start backend in background
echo "Starting backend server..."
cd backend
npm install
npm start &
BACKEND_PID=$!
cd ..

# Wait for backend to start
echo "Waiting for backend to initialize..."
sleep 5

# Start frontend
echo "Starting frontend..."
cd frontend
npm install
npm start &
FRONTEND_PID=$!
cd ..

echo
echo "🚀 MediIntel Hybrid Mode Started!"
echo "====================================="
echo "Frontend: http://localhost:3000"
echo "Backend: http://localhost:5000"
echo "NLP Service: http://localhost:8001/docs"
echo "Vision Service: http://localhost:8002/docs"
echo "MongoDB: localhost:27017"
echo
echo "To stop:"
echo "- AI services: docker-compose -f docker-compose-ai.yml down"
echo "- Backend: kill $BACKEND_PID"
echo "- Frontend: kill $FRONTEND_PID"
echo
echo "Press Ctrl+C to stop all services"

# Function to cleanup on exit
cleanup() {
    echo "Stopping services..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    docker-compose -f docker-compose-ai.yml down
    exit 0
}

# Trap Ctrl+C
trap cleanup INT

# Wait for user to stop
wait
