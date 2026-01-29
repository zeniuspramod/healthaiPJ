# Auth Gateway - Quick Start Guide

## 🚀 Deploy in 3 Steps

### Step 1: Configure Environment

```bash
# Copy and edit .env file
cp .env.example .env
# Edit .env with your database and secrets
```

### Step 2: Deploy

**Linux/Mac:**

```bash
chmod +x docker/deploy-auth-gateway.sh
./docker/deploy-auth-gateway.sh
```

**Windows:**

```powershell
.\docker\deploy-auth-gateway.ps1
```

### Step 3: Verify

```bash
curl http://localhost:3004/api/health
```

## 📋 Common Commands

```bash
# View logs
docker logs -f healthai-auth-gateway

# Restart
docker restart healthai-auth-gateway

# Stop
docker stop healthai-auth-gateway

# Remove
docker rm healthai-auth-gateway

# Rebuild
docker build -f docker/Dockerfile.auth-gateway -t healthai-auth-gateway:latest .
```

## 🔗 Access Points

- **Login:** http://localhost:3004/login
- **Health Check:** http://localhost:3004/api/health
- **Forgot Password:** http://localhost:3004/forgot-password
- **Reset Password:** http://localhost:3004/reset-password
- **Activate Account:** http://localhost:3004/activate

## 🐛 Troubleshooting

**Container won't start?**

```bash
docker logs healthai-auth-gateway
```

**Port already in use?**

```bash
# Find process using port 3004
netstat -ano | findstr :3004  # Windows
lsof -i :3004                  # Linux/Mac
```

**Database connection failed?**

- Check `MANAGEMENT_DATABASE_URL` in .env
- Verify database is running
- Test connection: `psql $MANAGEMENT_DATABASE_URL`

## 📚 Full Documentation

See [AUTH-GATEWAY-DEPLOYMENT.md](./AUTH-GATEWAY-DEPLOYMENT.md) for complete guide.
