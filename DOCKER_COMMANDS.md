# 🐳 Docker Commands Cheat Sheet

## Quick Reference

```bash
# Start everything
docker-compose up -d

# Stop everything
docker-compose down

# View logs
docker-compose logs -f

# Restart a service
docker-compose restart backend
```

## Service Management

### Start/Stop Services
```bash
# Start all services (detached mode)
docker-compose up -d

# Start specific service
docker-compose up -d backend

# Start with logs visible
docker-compose up

# Stop all services
docker-compose down

# Stop and remove volumes (deletes data!)
docker-compose down -v

# Restart all services
docker-compose restart

# Restart specific service
docker-compose restart backend
```

### Build & Rebuild
```bash
# Build images
docker-compose build

# Build without cache (clean build)
docker-compose build --no-cache

# Build and start
docker-compose up -d --build

# Rebuild specific service
docker-compose up -d --build backend
```

### Development Mode
```bash
# Start development environment (with hot reload)
docker-compose -f docker-compose.dev.yml up

# Stop development environment
docker-compose -f docker-compose.dev.yml down
```

## Logs & Monitoring

### View Logs
```bash
# All services (follow mode)
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend

# Last N lines
docker-compose logs --tail=100 backend

# Without follow mode (exit after showing)
docker-compose logs backend

# Multiple services
docker-compose logs backend frontend
```

### Service Status
```bash
# Check which services are running
docker-compose ps

# Detailed service info
docker inspect ams-backend

# Resource usage
docker stats

# Disk usage
docker system df
```

## Database Operations

### Access Database
```bash
# Open PostgreSQL CLI
docker-compose exec postgres psql -U ams_user -d applicant_system

# Run SQL query directly
docker-compose exec postgres psql -U ams_user -d applicant_system -c "SELECT * FROM users LIMIT 10;"
```

### Migrations
```bash
# Run migrations (auto-runs on backend startup)
docker-compose exec backend npx prisma migrate deploy

# Create new migration (development)
docker-compose exec backend npx prisma migrate dev --name add_new_field

# Reset database (WARNING: Deletes all data!)
docker-compose exec backend npx prisma migrate reset

# Generate Prisma Client
docker-compose exec backend npx prisma generate

# Open Prisma Studio
docker-compose exec backend npx prisma studio
```

### Backup & Restore
```bash
# Backup database to file
docker-compose exec postgres pg_dump -U ams_user applicant_system > backup.sql

# Backup with custom format (recommended)
docker-compose exec postgres pg_dump -U ams_user -Fc applicant_system > backup.dump

# Restore from SQL file
cat backup.sql | docker-compose exec -T postgres psql -U ams_user -d applicant_system

# Restore from dump file
docker-compose exec -T postgres pg_restore -U ams_user -d applicant_system < backup.dump

# Backup uploaded files
docker cp ams-backend:/app/uploads ./uploads-backup

# Restore uploaded files
docker cp ./uploads-backup/. ams-backend:/app/uploads/
```

## Container Management

### Shell Access
```bash
# Backend container shell
docker-compose exec backend sh

# Frontend container shell
docker-compose exec frontend sh

# Database container shell
docker-compose exec postgres sh

# Root access (if needed)
docker-compose exec -u root backend sh
```

### File Operations
```bash
# Copy file FROM container
docker cp ams-backend:/app/uploads/resume.pdf ./resume.pdf

# Copy file TO container
docker cp ./config.json ams-backend:/app/config.json

# View file in container
docker-compose exec backend cat /app/package.json
```

## Troubleshooting

### Clean Up
```bash
# Remove stopped containers
docker-compose rm

# Remove all unused containers, networks, images
docker system prune

# Remove volumes too (WARNING: Deletes data!)
docker system prune -a --volumes

# Remove specific volume
docker volume rm applicant_system_postgres_data
```

### Reset Everything
```bash
# Complete reset (Nuclear option!)
docker-compose down -v
docker system prune -a --volumes
docker-compose up -d --build
```

### Check Service Health
```bash
# Service health status
docker-compose ps

# Check backend health endpoint
curl http://localhost:3001/health

# Check if PostgreSQL is accepting connections
docker-compose exec postgres pg_isready -U ams_user

# Check Redis
docker-compose exec redis redis-cli ping
```

### Network Debugging
```bash
# List Docker networks
docker network ls

# Inspect network
docker network inspect applicant_system_ams-network

# Test connectivity between containers
docker-compose exec backend ping postgres
docker-compose exec frontend ping backend
```

## Scaling

### Scale Services
```bash
# Run 3 backend instances
docker-compose up -d --scale backend=3

# Scale down to 1
docker-compose up -d --scale backend=1
```

## Environment Variables

### Set Variables
```bash
# Use .env file (recommended)
cp .env.example .env
# Edit .env
docker-compose up -d

# Override on command line
GROQ_API_KEY=your-key docker-compose up -d

# Pass environment file
docker-compose --env-file .env.production up -d
```

## Updates

### Update Images
```bash
# Pull latest images
docker-compose pull

# Rebuild with latest code
docker-compose up -d --build

# Update specific service
docker-compose pull backend
docker-compose up -d --build backend
```

## Windows-Specific Commands

### PowerShell
```powershell
# Check port usage
netstat -ano | findstr :3000

# Kill process by port
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess | Stop-Process -Force

# Clean line endings (if needed)
(Get-Content setup-docker.sh) | Set-Content -Encoding UTF8 setup-docker.sh
```

### Command Prompt
```cmd
# Check port usage
netstat -ano | findstr :3000

# Kill process by PID
taskkill /PID <PID> /F
```

## Useful Combinations

### Full Restart
```bash
docker-compose down && docker-compose up -d
```

### View All Logs Since Start
```bash
docker-compose logs --since=0s -f
```

### Clean Build Everything
```bash
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

### Check All Service Health
```bash
docker-compose ps && curl -s http://localhost:3001/health && curl -s http://localhost:3000 > /dev/null && echo "All services healthy"
```

## Performance Monitoring

```bash
# Real-time container stats
docker stats

# Container processes
docker-compose top

# Network connections
docker-compose exec backend netstat -tuln
```

## Production Best Practices

```bash
# Always use detached mode
docker-compose up -d

# Check logs regularly
docker-compose logs --tail=100 backend

# Monitor disk usage
docker system df

# Periodic cleanup (keeps last 24h)
docker system prune --filter "until=24h"

# Backup before major changes
./backup.sh  # Create your backup script

# Test in staging first
docker-compose -f docker-compose.staging.yml up -d
```

## Emergency Commands

```bash
# Kill everything immediately
docker kill $(docker ps -q)

# Remove everything (DANGER!)
docker system prune -a --volumes -f

# Force rebuild from scratch
docker-compose down -v --rmi all
docker-compose up -d --build
```

## Quick Aliases (Add to .bashrc or .zshrc)

```bash
# Start services
alias dc-up="docker-compose up -d"

# Stop services
alias dc-down="docker-compose down"

# View logs
alias dc-logs="docker-compose logs -f"

# Restart
alias dc-restart="docker-compose restart"

# Status
alias dc-ps="docker-compose ps"

# Backend shell
alias dc-sh-backend="docker-compose exec backend sh"

# Database shell
alias dc-db="docker-compose exec postgres psql -U ams_user -d applicant_system"
```

---

## 📝 Most Common Commands

**Daily Use:**
```bash
docker-compose up -d           # Start
docker-compose logs -f         # Watch logs
docker-compose restart         # Restart
docker-compose down            # Stop
```

**Development:**
```bash
docker-compose up -d --build   # Rebuild & start
docker-compose logs backend -f # Backend logs
docker-compose exec backend sh # Shell access
```

**Troubleshooting:**
```bash
docker-compose ps              # Check status
docker-compose logs backend    # Check logs
docker-compose restart backend # Restart service
docker system df               # Check disk usage
```

**Database:**
```bash
# Backup
docker-compose exec postgres pg_dump -U ams_user applicant_system > backup.sql

# Shell access
docker-compose exec postgres psql -U ams_user -d applicant_system

# GUI access
http://localhost:8080  # Adminer
```

---

**💡 Pro Tip:** Add `-f docker-compose.dev.yml` to any command to use the development environment!

Example: `docker-compose -f docker-compose.dev.yml up -d`
