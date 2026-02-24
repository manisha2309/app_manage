# Deployment on Company Server

## AppArmor Error Fix

If you encounter this error during build:
```
apparmor failed to apply profile: write fsmount:fscontext:proc/thread-self/attr/apparmor/exec: no such file or directory
```

### Solution 1: Server Admin Fix (Recommended)

Ask your server administrator to run:

```bash
# Restart Docker daemon
sudo systemctl restart docker

# If still failing, disable AppArmor for Docker
sudo aa-remove-unknown
sudo systemctl restart docker

# Or reload AppArmor profiles
sudo apparmor_parser -r /etc/apparmor.d/docker
sudo systemctl restart docker
```

### Solution 2: Project Workaround (Already Applied)

The `docker-compose.yml` has been updated with `security_opt` to bypass AppArmor:

```yaml
backend:
  security_opt:
    - apparmor:unconfined

frontend:
  security_opt:
    - apparmor:unconfined
```

## Deployment Steps

1. **Clone the repository on server:**
```bash
git clone https://gitlab.com/aditya.raj6/application-management-system.git
cd application-management-system
```

2. **Create environment file:**
```bash
cp .env.example .env
nano .env  # Edit with your values
```

3. **Build and start containers (WITH AppArmor fix):**

**Option A: Use legacy builder (EASIEST)**
```bash
# Disable BuildKit to use legacy builder (avoids AppArmor issue)
export DOCKER_BUILDKIT=0
docker-compose up -d --build
```

**Option B: Ask admin to fix AppArmor (BEST for production)**
```bash
# Server admin runs these commands ONCE:
sudo systemctl stop docker
sudo aa-remove-unknown
sudo systemctl start docker

# Then you can build normally:
docker-compose up -d --build
```

**Option C: Configure Docker daemon (Persistent fix)**

Ask server admin to create/edit `/etc/docker/daemon.json`:
```json
{
  "security-opt": ["apparmor=unconfined"]
}
```

Then restart Docker:
```bash
sudo systemctl restart docker
docker-compose up -d --build
```

4. **Check logs if errors occur:**
```bash
docker-compose logs -f backend
docker-compose logs -f frontend
```

5. **Verify services are running:**
```bash
docker-compose ps
```

## Access Application

- **Frontend:** http://server-ip:3100 (changed from 3000 to avoid conflicts)
- **Backend API:** http://server-ip:3002 (changed from 3001 to avoid conflicts)
- **Database Admin:** http://server-ip:8080 (use host=server-ip, port=5433 to connect)
- **RabbitMQ Admin:** http://server-ip:15672
- **Redis:** server-ip:6380 (changed from 6379 to avoid conflicts)

**Note:** 
- PostgreSQL runs on port **5433** externally (changed from 5432)
- Backend API runs on port **3002** externally (changed from 3001)
- Frontend runs on port **3100** externally (changed from 3000)
- Redis runs on port **6380** externally (changed from 6379)

All ports changed to avoid conflicts with existing services on the server.

## Troubleshooting

### Port Conflicts

If you get "port is already allocated" errors:

```bash
# Check what's using the ports
sudo lsof -i :5432
sudo lsof -i :3000
sudo lsof -i :3001
sudo lsof -i :8080

# Stop existing services if needed
sudo systemctl stop postgresql
sudo systemctl stop nginx  # or apache2

# OR change ports in docker-compose.yml to available ports
```

### If containers fail to start:

```bash
# Check Docker daemon status
sudo systemctl status docker

# Check AppArmor status
sudo aa-status

# Rebuild without cache
docker-compose build --no-cache
docker-compose up -d
```

### If npm install fails:

```bash
# Clear Docker build cache
docker system prune -a
docker-compose build --no-cache
```

### If database connection fails:

```bash
# Check PostgreSQL logs
docker-compose logs postgres

# Restart database
docker-compose restart postgres

# Verify database health
docker exec -it ams-postgres pg_isready -U ams_user
```

## Production Checklist

- [ ] Change default passwords in `.env`
- [ ] Set strong `JWT_SECRET`
- [ ] Configure firewall rules (allow only necessary ports)
- [ ] Set up SSL certificates (use nginx reverse proxy)
- [ ] Configure backup for PostgreSQL data
- [ ] Set resource limits in docker-compose.yml
- [ ] Enable Docker logging driver
- [ ] Set up monitoring (Prometheus/Grafana)
- [ ] Configure log rotation

## Security Notes

The `apparmor:unconfined` setting disables AppArmor for these containers. This is a workaround for deployment issues but reduces container security isolation.

**Alternative (More Secure):**
Ask your server admin to fix the AppArmor configuration instead of disabling it, then remove the `security_opt` lines from docker-compose.yml.
