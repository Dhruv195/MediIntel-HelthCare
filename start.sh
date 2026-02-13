#!/bin/bash

# MediIntel - Startup Script
echo "🏥 Starting MediIntel - AI-Powered Medical Intelligence Assistant"
echo "=================================================="

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker is not running. Please start Docker Desktop first."
    exit 1
fi

# Check if docker-compose is available
if ! command -v docker-compose &> /dev/null; then
    echo "❌ docker-compose is not installed. Please install Docker Compose."
    exit 1
fi

echo "✅ Docker is running"
echo "🚀 Building and starting all services..."

# Build and start all services
docker-compose up --build

echo "🎉 MediIntel is starting up!"
echo ""
echo "📍 Service URLs:"
echo "   Frontend:     http://localhost:3000"
echo "   Backend API:  http://localhost:5000"
echo "   NLP Service:  http://localhost:8001"
echo "   Vision Service: http://localhost:8002"
echo "   MongoDB:      localhost:27017"
echo ""
echo "👥 Demo Accounts:"
echo "   Patient:      patient@mediintel.com / password123"
echo "   Doctor:       doctor@mediintel.com / password123"
echo "   Admin:        admin@mediintel.com / password123"
echo ""
echo "Press Ctrl+C to stop all services"