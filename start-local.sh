#!/bin/bash

echo "🏥 Starting MediIntel - Local Development Mode"
echo "============================================"
echo

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo "MongoDB is not installed or not in PATH."
    echo "Please install MongoDB:"
    echo "  - Ubuntu: sudo apt install mongodb"
    echo "  - macOS: brew install mongodb-community"
    echo
    echo "After installing MongoDB, run this script again."
    exit 1
fi

# Create MongoDB data directory if it doesn't exist
mkdir -p ~/data/db

# Start MongoDB (if not already running)
echo "Starting MongoDB service..."
if pgrep mongod > /dev/null; then
    echo "MongoDB is already running"
else
    mongod --dbpath ~/data/db &
    echo "Started MongoDB"
    # Wait for MongoDB to start
    sleep 5
fi

# Initialize MongoDB with seed data
echo "Initializing MongoDB with seed data..."
cd backend
npm install
node scripts/seed.js

# Start backend server in a new terminal
echo "Starting backend server..."
cd ..
gnome-terminal --title="MediIntel Backend" -- bash -c "cd backend && npm start" 2>/dev/null || \
xterm -T "MediIntel Backend" -e "cd backend && npm start" 2>/dev/null || \
osascript -e 'tell app "Terminal" to do script "cd '$(pwd)'/backend && npm start"' 2>/dev/null || \
echo "Could not open a new terminal window. Please start the backend manually: cd backend && npm start"

# Wait for backend to initialize
echo "Waiting for backend to initialize..."
sleep 5

# Start NLP service in a new terminal
echo "Starting NLP service..."
gnome-terminal --title="MediIntel NLP Service" -- bash -c "cd ai-services/nlp-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001" 2>/dev/null || \
xterm -T "MediIntel NLP Service" -e "cd ai-services/nlp-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001" 2>/dev/null || \
osascript -e 'tell app "Terminal" to do script "cd '$(pwd)'/ai-services/nlp-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001"' 2>/dev/null || \
echo "Could not open a new terminal window. Please start the NLP service manually: cd ai-services/nlp-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8001"

# Start Vision service in a new terminal
echo "Starting Vision service..."
gnome-terminal --title="MediIntel Vision Service" -- bash -c "cd ai-services/vision-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8002" 2>/dev/null || \
xterm -T "MediIntel Vision Service" -e "cd ai-services/vision-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8002" 2>/dev/null || \
osascript -e 'tell app "Terminal" to do script "cd '$(pwd)'/ai-services/vision-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8002"' 2>/dev/null || \
echo "Could not open a new terminal window. Please start the Vision service manually: cd ai-services/vision-service && pip install -r requirements.txt && python -m uvicorn app.main:app --host 0.0.0.0 --port 8002"

# Start frontend in the current terminal
echo "Starting frontend..."
cd frontend
npm install
npm start
