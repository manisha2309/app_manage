@echo off
REM Docker Setup Script for Windows

echo ========================================
echo   Applicant Management System Setup
echo ========================================
echo.

REM Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Docker is not running. Please start Docker Desktop.
    pause
    exit /b 1
)

echo [OK] Docker is running
echo.

REM Check if .env file exists
if not exist .env (
    echo [INFO] Creating .env file from .env.example...
    copy .env.example .env
    echo [WARN] Please edit .env file with your API keys!
    echo.
    pause
)

REM Pull latest images
echo [INFO] Pulling latest Docker images...
docker-compose pull

REM Build containers
echo [INFO] Building containers...
docker-compose build

REM Start services
echo [INFO] Starting services...
docker-compose up -d

REM Wait for services to be healthy
echo [INFO] Waiting for services to be healthy...
timeout /t 10 /nobreak >nul

REM Check status
echo.
echo ========================================
echo   Service Status
echo ========================================
docker-compose ps

echo.
echo ========================================
echo   Access URLs
echo ========================================
echo Frontend:  http://localhost:3000
echo Backend:   http://localhost:3001
echo Adminer:   http://localhost:8080
echo RabbitMQ:  http://localhost:15672
echo ========================================
echo.
echo Setup complete! Check logs with:
echo   docker-compose logs -f
echo.

pause
