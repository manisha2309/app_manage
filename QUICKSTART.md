# 🚀 Quick Start - Docker Edition

## Prerequisites
- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Docker Compose
- 4GB RAM minimum, 8GB recommended

## Installation Steps

### 1️⃣ Clone & Configure

```bash
# Clone the repository (if not already)
cd "C:\Users\rajad\Desktop\Applicant System"

# Copy environment file
cp .env.example .env

# Edit .env with your API keys
notepad .env  # Windows
# or
nano .env     # Linux/Mac
```

**Required Environment Variables:**
- `JWT_SECRET`: A strong secret key (generate with: `openssl rand -base64 32`)
- `GROQ_API_KEY`: Your Groq API key for LLM
- `NEXT_PUBLIC_GITHUB_TOKEN`: Your GitHub personal access token
- `NEXT_PUBLIC_OLLAMA_ENDPOINT`: Your Ollama server endpoint (default: http://10.10.10.7:12434)

### 2️⃣ Start Services

**Windows:**
```cmd
setup-docker.bat
```

**Linux/Mac:**
```bash
chmod +x setup-docker.sh
./setup-docker.sh
```

**Or manually:**
```bash
docker-compose up -d
```

### 3️⃣ Access Application

| Service | URL | Credentials |
|---------|-----|-------------|
| 🌐 **Frontend** | http://localhost:3000 | - |
| 🔧 **Backend API** | http://localhost:3001 | - |
| 💾 **Adminer** | http://localhost:8080 | ams_user / ams_password |
| 🐰 **RabbitMQ** | http://localhost:15672 | ams_user / ams_password |

### 4️⃣ First Time Setup

The system will automatically:
1. ✅ Create database schema
2. ✅ Run migrations
3. ✅ Start all services

**No manual intervention needed!**

## Common Commands

```bash
# View logs
docker-compose logs -f

# Restart services
docker-compose restart

# Stop everything
docker-compose down

# Complete reset (deletes data!)
docker-compose down -v

# Rebuild after code changes
docker-compose up -d --build
```

## Verify Installation

### Check Service Health
```bash
docker-compose ps
```

All services should show `Up` and `healthy` status.

### Test Backend API
```bash
curl http://localhost:3001/health
```

Should return: `{"status":"ok"}`

### Test Frontend
Open http://localhost:3000 - you should see the application homepage.

## Troubleshooting

### ❌ Port Already in Use
```bash
# Check what's using the port
netstat -ano | findstr :3000

# Kill the process or change port in docker-compose.yml
```

### ❌ Database Connection Failed
```bash
# Check PostgreSQL logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres
```

### ❌ Build Failed
```bash
# Clean rebuild
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

### ❌ Out of Disk Space
```bash
# Clean up unused Docker resources
docker system prune -a --volumes

# WARNING: This removes ALL unused containers, images, and volumes!
```

## Development vs Production

### Development (Hot Reload)
Use this for active development with code changes:

```bash
# Start only infrastructure
docker-compose up -d postgres redis rabbitmq

# Run backend locally
cd backend
npm install
npm run start:dev

# Run frontend locally (separate terminal)
cd frontend
npm install
npm run dev
```

### Production
Use Docker Compose for production deployment:

```bash
# Build and start everything
docker-compose up -d --build

# Check everything is running
docker-compose ps

# Monitor logs
docker-compose logs -f backend frontend
```

## Data Migration from localStorage

If migrating from localStorage to PostgreSQL:

1. **Export your data:**
   - Open browser console on old system
   - Run: `console.log(JSON.stringify(localStorage))`
   - Copy the output

2. **Create migration script** (backend):
   ```typescript
   // Create backend/src/scripts/migrate-localStorage.ts
   // Parse localStorage JSON and insert into database via Prisma
   ```

3. **Run migration:**
   ```bash
   docker-compose exec backend node dist/scripts/migrate-localStorage.js
   ```

## Backup & Restore

### Backup Database
```bash
docker-compose exec postgres pg_dump -U ams_user applicant_system > backup.sql
```

### Restore Database
```bash
cat backup.sql | docker-compose exec -T postgres psql -U ams_user -d applicant_system
```

### Backup Uploaded Files
```bash
docker cp ams-backend:/app/uploads ./uploads-backup
```

## Performance Tuning

### Increase Docker Resources
1. Open Docker Desktop
2. Settings → Resources
3. Set:
   - **CPUs:** 4+
   - **Memory:** 8GB+
   - **Swap:** 2GB+
   - **Disk:** 64GB+

### Scale Backend (Production)
```bash
# Run 3 backend instances
docker-compose up -d --scale backend=3
```

Add a reverse proxy (Nginx) for load balancing.

## Monitoring

### Resource Usage
```bash
docker stats
```

### Service Health
```bash
# Check all services
docker-compose ps

# Check specific service logs
docker-compose logs backend --tail=100 -f
```

## Next Steps

1. ✅ Configure your API keys in `.env`
2. ✅ Start services with `docker-compose up -d`
3. ✅ Access frontend at http://localhost:3000
4. 📝 Create your first job posting
5. 📤 Upload candidate resumes
6. 🤖 Analyze candidates with AI

## Support

For detailed documentation, see:
- [DOCKER_SETUP.md](./DOCKER_SETUP.md) - Complete Docker guide
- [README.md](./README.md) - Application documentation

**Need help?**
- Check logs: `docker-compose logs`
- Restart: `docker-compose restart`
- Full reset: `docker-compose down -v && docker-compose up -d`

---

**🎉 You're all set! The application is running in Docker with persistent storage.**

No more localStorage quota issues! 🚀
