# 🚀 START HERE - Get Your Application Running in 5 Minutes

## What You're About to Do

Transform your application from using limited browser storage (5MB) to unlimited cloud-ready database storage using Docker.

**Before:** localStorage (5-10MB limit) → Constant quota errors ❌  
**After:** PostgreSQL (unlimited) → No more storage issues! ✅

---

## Prerequisites (1 minute)

**Windows:**
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) installed and running
- PowerShell or Command Prompt

**Mac/Linux:**
- Docker installed: `docker --version`
- Docker Compose installed: `docker-compose --version`

**Check if Docker is running:**
```bash
docker ps
```
If you see a list (even if empty), you're good!

---

## Setup Instructions (3 minutes)

### Step 1: Configure Environment Variables

**Windows (PowerShell):**
```powershell
cd "C:\Users\rajad\Desktop\Applicant System"
Copy-Item .env.example .env
notepad .env
```

**Mac/Linux:**
```bash
cd "/path/to/Applicant System"
cp .env.example .env
nano .env  # or use: code .env, vim .env
```

**Edit these required fields in `.env`:**
```ini
# REQUIRED: Generate a secure secret
JWT_SECRET=your-random-secret-here-minimum-32-characters

# REQUIRED: Your Groq API key for AI analysis
GROQ_API_KEY=gsk_your_groq_api_key_here

# OPTIONAL: GitHub token for repository verification (recommended)
NEXT_PUBLIC_GITHUB_TOKEN=ghp_your_github_token_here

# Company Ollama endpoint (already configured)
NEXT_PUBLIC_OLLAMA_ENDPOINT=http://10.10.10.7:12434/api/generate
NEXT_PUBLIC_OLLAMA_MODEL=deepseek-r1:32b
```

**How to generate JWT_SECRET:**
```bash
# Windows PowerShell
[Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))

# Mac/Linux
openssl rand -base64 32
```

**How to get GROQ_API_KEY:**
1. Visit https://console.groq.com/keys
2. Sign up/login
3. Click "Create API Key"
4. Copy the key

**How to get GitHub token (optional but recommended):**
1. Visit https://github.com/settings/tokens/new
2. Check scope: `public_repo` (or `repo` for private)
3. Click "Generate token"
4. Copy the token immediately (you won't see it again!)

### Step 2: Start Everything

**Option A: Automated Script (Easiest)**

**Windows:**
```cmd
setup-docker.bat
```

**Mac/Linux:**
```bash
chmod +x setup-docker.sh
./setup-docker.sh
```

**Option B: Manual Commands**
```bash
# Pull images
docker-compose pull

# Build containers
docker-compose build

# Start services
docker-compose up -d

# Wait 30 seconds for services to initialize...

# Check status
docker-compose ps
```

You should see all services as "Up (healthy)":
```
NAME              STATUS
ams-backend       Up (healthy)
ams-frontend      Up (healthy)
ams-postgres      Up (healthy)
ams-redis         Up (healthy)
ams-rabbitmq      Up (healthy)
ams-adminer       Up
```

### Step 3: Access Your Application (30 seconds)

**Main Application:**  
🌐 http://localhost:3000

**API Health Check:**  
📡 http://localhost:3001/health (should show `{"status":"ok"}`)

**Database GUI (Adminer):**  
🗄️ http://localhost:8080
- System: PostgreSQL
- Server: postgres
- Username: ams_user
- Password: ams_password
- Database: applicant_system

**RabbitMQ Management:**  
🐰 http://localhost:15672  
- Username: ams_user
- Password: ams_password

---

## Verify Everything Works

### Test 1: Frontend
1. Open http://localhost:3000
2. You should see the login page or dashboard
3. No console errors in browser DevTools (F12)

### Test 2: Backend
```bash
curl http://localhost:3001/health
```
Should return: `{"status":"ok"}`

### Test 3: Database
```bash
docker-compose exec postgres psql -U ams_user -d applicant_system -c "SELECT version();"
```
Should show PostgreSQL version

### Test 4: Upload Resume
1. Go to http://localhost:3000/candidates
2. Upload a test resume (PDF)
3. Check the analysis appears
4. **No more quota errors!** 🎉

---

## Common Issues & Solutions

### Issue: "Cannot connect to Docker daemon"
**Solution:**
- Make sure Docker Desktop is running (Windows/Mac)
- Check system tray for Docker icon
- Restart Docker Desktop

### Issue: "Port already in use"
**Solution:**
```bash
# Check what's using the port
netstat -ano | findstr :3000  # Windows
lsof -i :3000                  # Mac/Linux

# Kill the process using the port
# Then restart: docker-compose up -d
```

### Issue: Services not "healthy"
**Solution:**
```bash
# Check logs for errors
docker-compose logs backend
docker-compose logs frontend

# Try restarting
docker-compose restart backend frontend
```

### Issue: "npm install" errors during build
**Solution:**
```bash
# Clean build
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

### Issue: Database connection failed
**Solution:**
```bash
# Check PostgreSQL is running
docker-compose ps postgres

# Check health
docker-compose exec postgres pg_isready -U ams_user

# If not working, restart
docker-compose restart postgres
sleep 10
docker-compose restart backend
```

---

## Daily Operations

### Start Services (Morning)
```bash
cd "C:\Users\rajad\Desktop\Applicant System"
docker-compose up -d
```

### Stop Services (Evening)
```bash
docker-compose down
```

### View Logs (Debugging)
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f backend

# Last 100 lines
docker-compose logs --tail=100 backend
```

### Restart Service (After Code Changes)
```bash
# Rebuild and restart
docker-compose up -d --build backend

# Or just restart
docker-compose restart backend
```

---

## Development Mode (Hot Reload)

For active development with automatic code reloading:

```bash
# Start development environment
docker-compose -f docker-compose.dev.yml up

# Keep terminal open to see logs
# Code changes auto-reload!
# Press Ctrl+C to stop
```

**Benefits:**
- ✅ Changes to `backend/src/` auto-reload backend
- ✅ Changes to `frontend/app/` auto-reload frontend
- ✅ No need to rebuild containers
- ✅ Faster development cycle

---

## Backup Your Data

### Quick Backup (Before Major Changes)
```bash
# Backup database
docker-compose exec postgres pg_dump -U ams_user applicant_system > backup-$(date +%Y%m%d).sql

# Backup uploads folder
docker cp ams-backend:/app/uploads ./uploads-backup
```

### Restore Backup
```bash
# Restore database
cat backup-20250224.sql | docker-compose exec -T postgres psql -U ams_user -d applicant_system

# Restore uploads
docker cp ./uploads-backup/. ams-backend:/app/uploads/
```

---

## Migrating from localStorage (Optional)

If you have existing data in browser localStorage:

### Step 1: Export localStorage Data
1. Open your OLD application (without Docker)
2. Press F12 (DevTools) → Console tab
3. Run this script:
```javascript
const data = {};
['applications', 'jobs', 'interviews', 'applicants'].forEach(key => {
  const value = localStorage.getItem(key);
  if (value) data[key] = value;
});
console.log(JSON.stringify(data, null, 2));
// Copy the output
```
4. Save output to a file: `localStorage-export.json`

### Step 2: Import to PostgreSQL
```bash
# Copy export file to backend container
docker cp localStorage-export.json ams-backend:/app/

# Create migration script (we'll add this later)
# For now, manually insert via Adminer:
# 1. Open http://localhost:8080
# 2. Login with credentials
# 3. Insert data via SQL
```

---

## Next Steps

### Production Deployment
See: [DOCKER_SETUP.md](DOCKER_SETUP.md#production-deployment) for:
- SSL/HTTPS configuration
- Domain setup
- Environment-specific configs
- Security hardening

### Monitoring
- Add Prometheus + Grafana for metrics
- Configure alerting
- Set up log aggregation

### Scaling
```bash
# Run multiple backend instances
docker-compose up -d --scale backend=3
```

### Advanced Features
- Load balancing with Nginx
- Redis caching optimization
- RabbitMQ job queues
- CI/CD pipeline setup

---

## Help & Documentation

- **Quick Start:** You're reading it! 🎉
- **Full Setup Guide:** [DOCKER_SETUP.md](DOCKER_SETUP.md)
- **Commands Reference:** [DOCKER_COMMANDS.md](DOCKER_COMMANDS.md)
- **High-Level Overview:** [DOCKER_SUMMARY.md](DOCKER_SUMMARY.md)
- **Quick Reference:** [QUICKSTART.md](QUICKSTART.md)

---

## Summary

**What You Just Did:**
1. ✅ Generated JWT secret and added API keys
2. ✅ Started 6 services with Docker Compose
3. ✅ Migrated from 5MB localStorage to unlimited PostgreSQL
4. ✅ Enabled multi-user support
5. ✅ Made your application production-ready

**Storage Quota Issues?**  
**GONE FOREVER!** 🎉

Your application now runs on professional infrastructure with:
- 💾 **Unlimited storage** (PostgreSQL)
- 🔄 **Persistent data** (survives restarts)
- 🚀 **Scalable** (add more containers easily)
- 🔒 **Secure** (proper authentication)
- 📊 **Monitorable** (health checks, logs)

---

## Quick Access Links

After starting Docker services:

| Service | URL | Credentials |
|---------|-----|-------------|
| **Frontend** | http://localhost:3000 | Your app login |
| **Backend API** | http://localhost:3001/health | N/A |
| **Database GUI** | http://localhost:8080 | ams_user / ams_password |
| **Message Queue** | http://localhost:15672 | ams_user / ams_password |

---

**🎯 You're all set! Start building amazing features without worrying about storage limits!**

Need help? Check the other documentation files or the logs: `docker-compose logs -f`
