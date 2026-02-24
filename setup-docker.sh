#!/bin/bash
# Docker Setup Script for Linux/Mac

set -e

echo "========================================"
echo "  Applicant Management System Setup"
echo "========================================"
echo ""

# Check if Docker is running
if ! docker info > /dev/null 2>&1; then
    echo "[ERROR] Docker is not running. Please start Docker."
    exit 1
fi

echo "[OK] Docker is running"
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "[INFO] Creating .env file from .env.example..."
    cp .env.example .env
    echo "[WARN] Please edit .env file with your API keys!"
    echo ""
    read -p "Press Enter to continue after editing .env..."
fi

# Pull latest images
echo "[INFO] Pulling latest Docker images..."
docker-compose pull

# Build containers
echo "[INFO] Building containers..."
docker-compose build

# Start services
echo "[INFO] Starting services..."
docker-compose up -d

# Wait for services to be healthy
echo "[INFO] Waiting for services to be healthy..."
sleep 10

# Check status
echo ""
echo "========================================"
echo "  Service Status"
echo "========================================"
docker-compose ps

echo ""
echo "========================================"
echo "  Access URLs"
echo "========================================"
echo "Frontend:  http://localhost:3000"
echo "Backend:   http://localhost:3001"
echo "Adminer:   http://localhost:8080"
echo "RabbitMQ:  http://localhost:15672"
echo "========================================"
echo ""
echo "Setup complete! Check logs with:"
echo "  docker-compose logs -f"
echo ""
