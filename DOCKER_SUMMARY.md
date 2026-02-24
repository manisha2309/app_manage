# 🐳 Docker Environment Summary

## ✅ What's Been Set Up

### Infrastructure Services
- **PostgreSQL 16** - Main database (persistent storage)
- **Redis 7** - Caching layer
- **RabbitMQ 3** - Message broker for async tasks
- **Adminer** - Database management GUI

### Application Services
- **Backend** (NestJS + Prisma) - REST API on port 3001
- **Frontend** (Next.js) - Web application on port 3000

### Docker Configuration Files Created

```
Applicant System/
├── docker-compose.yml           # Production setup
├── docker-compose.dev.yml       # Development with hot reload
├── .env.example                 # Environment template
├── DOCKER_SETUP.md             # Complete Docker guide
├── QUICKSTART.md               # Quick start guide
├── setup-docker.bat            # Windows setup script
├── setup-docker.sh             # Linux/Mac setup script
│
├── backend/
│   ├── Dockerfile              # Production backend image
│   ├── Dockerfile.dev          # Development backend image
│   └── .dockerignore
│
└── frontend/
    ├── Dockerfile              # Production frontend image
    ├── Dockerfile.dev          # Development frontend image
    └── .dockerignore
```

## 🎯 Benefits Over localStorage

### Before (localStorage)
- ❌ 5-10MB storage limit
- ❌ Data lost on cache clear
- ❌ No concurrent access
- ❌ Client-side only
- ❌ No queries/indexing
- ❌ Security concerns

### After (PostgreSQL + Docker)
- ✅ Unlimited storage
- ✅ Persistent data
- ✅ Multi-user support
- ✅ Server-side processing
- ✅ Complex queries & relations
- ✅ Secure with authentication
- ✅ Automatic backups possible
- ✅ Scalable architecture

## 🚀 Getting Started

### Production (Recommended)
```bash
# 1. Configure environment
cp .env.example .env
# Edit .env with your API keys

# 2. Start everything
docker-compose up -d

# 3. Access application
# Frontend: http://localhost:3000
# Backend:  http://localhost:3001
# Adminer:  http://localhost:8080
```

### Development (With Hot Reload)
```bash
# Start with development config
docker-compose -f docker-compose.dev.yml up

# Changes to code will auto-reload
```

### Hybrid (Infrastructure only)
```bash
# Start only database, redis, rabbitmq
docker-compose up -d postgres redis rabbitmq

# Run backend locally
cd backend && npm run start:dev

# Run frontend locally
cd frontend && npm run dev
```

## 📊 Data Storage

### Database Schema (Prisma)
Already configured with tables for:
- ✅ Users & Authentication
- ✅ Jobs & Postings
- ✅ Applicants
- ✅ Applications
- ✅ Interviews
- ✅ Feedback
- ✅ Resume Analysis Results

### Volumes (Persistent Storage)
```bash
# Production volumes
postgres_data          # Database files
redis_data            # Cache data
rabbitmq_data         # Message queue
backend_uploads       # Resume PDFs & files

# Development volumes
postgres_dev_data     # Separate dev database
redis_dev_data
rabbitmq_dev_data
backend_dev_uploads
```

## 🔧 Common Operations

### Start/Stop
```bash
docker-compose up -d          # Start all
docker-compose down           # Stop all
docker-compose restart        # Restart all
```

### Logs
```bash
docker-compose logs -f                    # All services
docker-compose logs -f backend            # Backend only
docker-compose logs --tail=100 frontend   # Last 100 lines
```

### Database Operations
```bash
# Migrations (auto-run on startup)
docker-compose exec backend npx prisma migrate deploy

# Open database CLI
docker-compose exec postgres psql -U ams_user -d applicant_system

# Backup database
docker-compose exec postgres pg_dump -U ams_user applicant_system > backup.sql

# Restore database
cat backup.sql | docker-compose exec -T postgres psql -U ams_user -d applicant_system
```

### Rebuild After Code Changes
```bash
# Rebuild all
docker-compose up -d --build

# Rebuild specific service
docker-compose up -d --build backend
```

### Clean Reset
```bash
# Stop and remove everything including data
docker-compose down -v

# Restart fresh
docker-compose up -d
```

## 🔐 Security Configuration

### Required Environment Variables

Must be set in `.env`:

```bash
# Strong JWT secret (generate: openssl rand -base64 32)
JWT_SECRET=your-secure-secret-here

# LLM API Key
GROQ_API_KEY=your-groq-api-key

# GitHub Token (for repo verification)
NEXT_PUBLIC_GITHUB_TOKEN=ghp_xxxxxxxxxxxxx

# Ollama Server
NEXT_PUBLIC_OLLAMA_ENDPOINT=http://10.10.10.7:12434
NEXT_PUBLIC_OLLAMA_MODEL=deepseek-r1:32b
```

### Production Checklist
- [ ] Change default database passwords
- [ ] Use strong JWT_SECRET
- [ ] Enable HTTPS (reverse proxy)
- [ ] Don't expose database ports publicly
- [ ] Regular backups
- [ ] Monitor resource usage
- [ ] Update Docker images regularly

## 📈 Monitoring & Health

### Service Health Checks
```bash
# Check all services
docker-compose ps

# All should show "healthy" status
```

### Resource Usage
```bash
# Real-time stats
docker stats

# Disk usage
docker system df
```

### URLs
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Backend Health**: http://localhost:3001/health
- **API Docs**: http://localhost:3001/api (Swagger)
- **Adminer**: http://localhost:8080
- **RabbitMQ UI**: http://localhost:15672

## 🐛 Troubleshooting

### Port Conflicts
```powershell
# Windows - Find what's using port
netstat -ano | findstr :3000

# Kill process by PID
taskkill /PID <PID> /F
```

```bash
# Linux/Mac
lsof -ti:3000 | xargs kill -9
```

### Database Connection Issues
```bash
# Check PostgreSQL health
docker-compose logs postgres

# Restart database
docker-compose restart postgres

# Check connection
docker-compose exec postgres psql -U ams_user -d applicant_system -c "SELECT 1"
```

### Build Failures
```bash
# Clean build
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### Out of Space
```bash
# Clean unused resources
docker system prune -a --volumes

# Be careful - this removes EVERYTHING unused!
```

## 📦 Migrating from localStorage

If you have existing data in localStorage:

### Export Data (Browser Console)
```javascript
// Export all localStorage data
const data = {};
for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    data[key] = localStorage.getItem(key);
}
console.log(JSON.stringify(data, null, 2));
// Copy the output
```

### Import to PostgreSQL
Create a migration script in backend:
```typescript
// backend/src/scripts/import-localStorage.ts
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';

const prisma = new PrismaClient();

async function importData() {
  const localStorageData = JSON.parse(fs.readFileSync('localStorage-export.json', 'utf-8'));
  
  // Parse and import applications
  const applications = JSON.parse(localStorageData.applications || '[]');
  
  for (const app of applications) {
    await prisma.application.create({
      data: {
        // Map localStorage fields to database schema
        // ... conversion logic
      }
    });
  }
}

importData();
```

## 🎓 Next Steps

1. **Configure Environment**
   - Copy `.env.example` to `.env`
   - Add your API keys
   - Customize settings

2. **Start Services**
   - Run `setup-docker.bat` (Windows) or `setup-docker.sh` (Linux/Mac)
   - Or manually: `docker-compose up -d`

3. **Verify Installation**
   - Check service health: `docker-compose ps`
   - Open frontend: http://localhost:3000
   - Test backend: http://localhost:3001/health

4. **Start Using**
   - Create job postings
   - Upload candidate resumes
   - AI analysis with unlimited storage!

## 📚 Documentation

- **[QUICKSTART.md](QUICKSTART.md)** - Fast setup guide
- **[DOCKER_SETUP.md](DOCKER_SETUP.md)** - Complete Docker documentation
- **[README.md](README.md)** - Application documentation
- **[backend/README.md](backend/README.md)** - Backend API documentation

## 🆘 Support

**Common Issues:**
- Check logs: `docker-compose logs -f`
- Restart services: `docker-compose restart`
- Full reset: `docker-compose down -v && docker-compose up -d`

**Still stuck?**
- Review DOCKER_SETUP.md troubleshooting section
- Check service health: `docker-compose ps`
- Verify environment variables in `.env`

---

## 🎉 Summary

You now have a **production-ready, containerized application** with:

✅ Persistent database storage (no more localStorage limits!)  
✅ Automatic migrations  
✅ Health checks & monitoring  
✅ Development & production environments  
✅ Easy backup & restore  
✅ Scalable architecture  

**Your storage problems are solved!** 🚀

Start with: `docker-compose up -d`
