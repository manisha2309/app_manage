#!/bin/bash

# Quick Deploy Script - Bypasses AppArmor issue
# Run this on company server

echo "🚀 Starting deployment with AppArmor workaround..."
echo ""
echo "⚠️  IMPORTANT: Using DOCKER_BUILDKIT=0 to bypass AppArmor security issue"
echo ""

# Disable BuildKit (avoids AppArmor issue during build)
export DOCKER_BUILDKIT=0

echo "📦 Building and starting containers (this may take 5-10 minutes)..."
docker-compose up -d --build

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Deployment complete!"
    echo ""
    echo "📊 Checking service status..."
    docker-compose ps
    
    echo ""
    echo "🌐 Access URLs:"
    echo "   Frontend:  http://$(hostname -I | awk '{print $1}'):3100"
    echo "   Backend:   http://$(hostname -I | awk '{print $1}'):3002"
    echo "   Database:  http://$(hostname -I | awk '{print $1}'):8080"
    echo "   RabbitMQ:  http://$(hostname -I | awk '{print $1}'):15672"
    echo ""
    echo "📝 View logs:"
    echo "   docker-compose logs -f backend"
    echo "   docker-compose logs -f frontend"
    echo ""
    echo "💡 To avoid this workaround in future, ask server admin to run:"
    echo "   sudo aa-remove-unknown && sudo systemctl restart docker"
else
    echo ""
    echo "❌ Deployment failed!"
    echo ""
    echo "🔍 Check errors above. If still AppArmor error, try:"
    echo "   1. Ask server admin to fix AppArmor (see SERVER_ADMIN_FIX.md)"
    echo "   2. Or run manually: DOCKER_BUILDKIT=0 docker-compose up -d --build"
    exit 1
fi
