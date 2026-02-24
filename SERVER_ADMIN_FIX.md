# For Server Administrator - AppArmor Build Error Fix

## Issue
Docker build fails with error:
```
apparmor failed to apply profile: write fsmount:fscontext:proc/thread-self/attr/apparmor/exec: no such file or directory
```

## Root Cause
AppArmor security module is interfering with Docker build process.

## Solution (Choose ONE)

### Option 1: Restart Docker (Quick Fix)
```bash
sudo systemctl restart docker
```

### Option 2: Remove Unknown AppArmor Profiles (Recommended)
```bash
sudo systemctl stop docker
sudo aa-remove-unknown
sudo systemctl start docker
```

### Option 3: Reload AppArmor Docker Profile
```bash
sudo apparmor_parser -r /etc/apparmor.d/docker
sudo systemctl restart docker
```

### Option 4: Configure Docker Daemon (Persistent)
Create or edit `/etc/docker/daemon.json`:
```json
{
  "security-opt": ["apparmor=unconfined"]
}
```

Then restart:
```bash
sudo systemctl daemon-reload
sudo systemctl restart docker
```

## Verify Fix
```bash
# Check Docker status
sudo systemctl status docker

# Check AppArmor status
sudo aa-status | grep docker

# Test build
docker run --rm alpine echo "Build test successful"
```

## Note
After admin applies any of these fixes, developers can deploy with:
```bash
docker-compose up -d --build
```

## Temporary Workaround (Without Admin Access)
If admin is unavailable, developers can use legacy builder:
```bash
export DOCKER_BUILDKIT=0
docker-compose up -d --build
```

This disables BuildKit which avoids the AppArmor issue but is slower.
