#!/bin/bash

# Quick Deploy Script - Bypasses AppArmor issue
# Run this on company server

echo "🚀 Starting deployment with AppArmor workaround..."

# Disable BuildKit (avoids AppArmor issue during build)
export DOCKER_BUILDKIT=0

echo "📦 Building and starting containers (this may take 5-10 minutes)..."
docker-compose up -d --build

echo ""
echo "✅ Deployment complete!"
echo ""
echo "📊 Checking service status..."
docker-compose ps

echo ""
echo "🌐 Access URLs:"
echo "   Frontend:  http://$(hostname -I | awk '{print $1}'):3000"
echo "   Backend:   http://$(hostname -I | awk '{print $1}'):3001"
echo "   Database:  http://$(hostname -I | awk '{print $1}'):8080"
echo ""
echo "📝 View logs:"
echo "   docker-compose logs -f backend"
echo "   docker-compose logs -f frontend"
