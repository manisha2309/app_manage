# 🐳 Docker Setup Guide

## Quick Start

1. **Copy environment files:**
```bash
cp .env.example .env
```

2. **Update `.env` with your API keys:**
   - `GROQ_API_KEY`: Your Groq API key
   - `NEXT_PUBLIC_GITHUB_TOKEN`: Your GitHub personal access token
   - `JWT_SECRET`: A strong secret key

3. **Start all services:**
```bash
docker-compose up -d
```

4. **Check service status:**
```bash
docker-compose ps
```

5. **View logs:**
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend
docker-compose logs -f frontend
```

## Services

| Service | URL | Description |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Next.js application |
| **Backend** | http://localhost:3001 | NestJS API server |
| **Adminer** | http://localhost:8080 | Database GUI (Login: ams_user/ams_password) |
| **RabbitMQ** | http://localhost:15672 | Message broker UI (Login: ams_user/ams_password) |
| **PostgreSQL** | localhost:5432 | Database server |
| **Redis** | localhost:6379 | Cache server |

## Database Management

### Initial Setup
The backend automatically runs migrations on startup. No manual intervention needed!

### Manual Migration
```bash
# Enter backend container
docker-compose exec backend sh

# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

### Database GUI Access
Visit http://localhost:8080 (Adminer):
- System: **PostgreSQL**
- Server: **postgres**
- Username: **ams_user**
- Password: **ams_password**
- Database: **applicant_system**

### Reset Database
```bash
# Stop and remove all containers and volumes
docker-compose down -v

# Restart everything
docker-compose up -d
```

## Common Commands

### Start/Stop Services
```bash
# Start all services
docker-compose up -d

# Stop all services
docker-compose down

# Restart a specific service
docker-compose restart backend
docker-compose restart frontend
```

### Rebuild Containers
```bash
# Rebuild all
docker-compose up -d --build

# Rebuild specific service
docker-compose up -d --build backend
```

### Shell Access
```bash
# Backend container
docker-compose exec backend sh

# Frontend container
docker-compose exec frontend sh

# Database container
docker-compose exec postgres psql -U ams_user -d applicant_system
```

### Clean Up
```bash
# Stop and remove containers
docker-compose down

# Remove containers and volumes (WARNING: Deletes all data!)
docker-compose down -v

# Remove containers, volumes, and images
docker-compose down -v --rmi all
```

## Development Workflow

### Local Development (without Docker)
```bash
# Start only infrastructure services
docker-compose up -d postgres redis rabbitmq

# Backend (separate terminal)
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

### Production Deployment
```bash
# Build and start all services
docker-compose up -d --build

# Scale services if needed
docker-compose up -d --scale backend=3
```

## Troubleshooting

### Port Already in Use
If you get port conflicts:
```bash
# Check what's using the port
netstat -ano | findstr :3000

# Kill the process or change the port in docker-compose.yml
```

### Database Connection Issues
```bash
# Check if PostgreSQL is healthy
docker-compose ps postgres

# Check logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

### File Upload Issues
```bash
# Check uploads volume
docker volume inspect applicant_system_backend_uploads

# Access files
docker-compose exec backend ls -la /app/uploads
```

### Performance Issues
```bash
# Check resource usage
docker stats

# Increase Docker resources in Docker Desktop settings
# Recommended: 4GB RAM, 2 CPUs minimum
```

## Data Persistence

All data is stored in Docker volumes:
- `postgres_data`: Database files
- `redis_data`: Cache data
- `rabbitmq_data`: Message queue data
- `backend_uploads`: Uploaded resumes and files

To backup:
```bash
# Backup database
docker-compose exec postgres pg_dump -U ams_user applicant_system > backup.sql

# Restore database
docker-compose exec -T postgres psql -U ams_user -d applicant_system < backup.sql
```

## Monitoring

### Health Checks
All services have health checks configured. Check status:
```bash
docker-compose ps
```

Healthy services show `healthy` in the status column.

### Logs
```bash
# Real-time logs for all services
docker-compose logs -f

# Last 100 lines
docker-compose logs --tail=100

# Specific service
docker-compose logs -f backend
```

## Security Notes

⚠️ **Important for Production:**

1. Change default passwords in `.env`:
   - `JWT_SECRET`
   - Database passwords (update in both `.env` and `docker-compose.yml`)
   - RabbitMQ credentials

2. Use HTTPS in production (configure reverse proxy like Nginx)

3. Don't expose database ports publicly (remove port mappings)

4. Regular backups of PostgreSQL data

5. Keep Docker images updated:
```bash
docker-compose pull
docker-compose up -d
```

## Support

For issues or questions:
- Check logs: `docker-compose logs`
- Restart services: `docker-compose restart`
- Full reset: `docker-compose down -v && docker-compose up -d`
