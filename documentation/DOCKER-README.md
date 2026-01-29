# Auth Gateway - Docker Deployment from Local Directory

This guide explains how to build and run the Auth Gateway Docker container from the `apps/auth-gateway` directory.

## Quick Start

### Prerequisites

- Docker installed and running
- Database accessible (PostgreSQL)
- Environment variables configured

### Deploy in 3 Steps

**Step 1: Navigate to auth-gateway directory**

```bash
cd apps/auth-gateway
```

**Step 2: Run deployment script**

**Windows (PowerShell):**

```powershell
.\docker-run.ps1
```

**Linux/Mac:**

```bash
chmod +x docker-run.sh
./docker-run.sh
```

**Step 3: Verify**

```bash
# Check logs
docker logs -f auth-gateway-local

# Test health endpoint
curl http://localhost:3004/api/health

# Open login page
open http://localhost:3004/login  # Mac
start http://localhost:3004/login # Windows
```

## Manual Docker Commands

### Build Image

```bash
docker build -t auth-gateway:local .
```

### Run Container

```bash
docker run -d \
  --name auth-gateway-local \
  -p 3004:3004 \
  -e NODE_ENV=production \
  -e PORT=3004 \
  -e MANAGEMENT_DATABASE_URL="your_database_url" \
  -e SESSION_SECRET="your_session_secret" \
  -e NEXTAUTH_SECRET="your_nextauth_secret" \
  -e NEXTAUTH_URL="http://localhost:3004" \
  -e JWT_SECRET="your_jwt_secret" \
  -e REDIS_HOST="host.docker.internal" \
  -e REDIS_PORT="6379" \
  --add-host=host.docker.internal:host-gateway \
  auth-gateway:local
```

## Environment Variables

The scripts will automatically load environment variables from:

1. Root `.env` file (`../../.env`)
2. Local `.env` file (`.env` in auth-gateway directory) - overrides root

### Required Variables

```env
# Database
MANAGEMENT_DATABASE_URL=postgresql://user:password@host:5432/database?schema=public

# Authentication
SESSION_SECRET=your-secure-session-secret-min-32-chars
NEXTAUTH_SECRET=your-secure-nextauth-secret-min-32-chars
NEXTAUTH_URL=http://localhost:3004
JWT_SECRET=your-secure-jwt-secret-base64-32-bytes

# Redis (Optional)
REDIS_HOST=host.docker.internal  # Use this to connect to localhost Redis
REDIS_PORT=6379
```

### Connecting to Localhost Services

When running Docker on Windows/Mac, use `host.docker.internal` to connect to services running on your host machine:

```env
# For PostgreSQL on localhost
MANAGEMENT_DATABASE_URL=postgresql://user:pass@host.docker.internal:5432/db

# For Redis on localhost
REDIS_HOST=host.docker.internal
REDIS_PORT=6379
```

## Container Management

### View Logs

```bash
# Follow logs (Ctrl+C to exit)
docker logs -f auth-gateway-local

# Last 100 lines
docker logs --tail 100 auth-gateway-local

# Logs with timestamps
docker logs -t auth-gateway-local
```

### Stop Container

```bash
docker stop auth-gateway-local
```

### Start Container

```bash
docker start auth-gateway-local
```

### Restart Container

```bash
docker restart auth-gateway-local
```

### Remove Container

```bash
docker stop auth-gateway-local
docker rm auth-gateway-local
```

### Access Container Shell

```bash
docker exec -it auth-gateway-local sh
```

### View Container Stats

```bash
docker stats auth-gateway-local
```

## Troubleshooting

### Build Fails

**Issue:** Dependencies not installing

```bash
# Clear Docker cache and rebuild
docker build --no-cache -t auth-gateway:local .
```

**Issue:** Module not found errors

```bash
# Ensure you're in the correct directory
pwd  # Should show .../apps/auth-gateway

# Check package.json exists
ls -la package.json
```

### Container Won't Start

**Check logs:**

```bash
docker logs auth-gateway-local
```

**Common issues:**

1. Port 3004 already in use
2. Database connection failed
3. Missing environment variables

### Port Already in Use

**Windows:**

```powershell
# Find process using port 3004
netstat -ano | findstr :3004

# Kill process (replace PID)
taskkill /PID <PID> /F
```

**Linux/Mac:**

```bash
# Find process
lsof -i :3004

# Kill process
kill -9 <PID>
```

### Database Connection Issues

**Test database connection:**

```bash
# From host machine
psql "postgresql://user:pass@localhost:5432/database"

# From Docker container
docker exec -it auth-gateway-local sh
# Then try to connect to database
```

**Common fixes:**

- Use `host.docker.internal` instead of `localhost`
- Ensure database is running
- Check firewall settings
- Verify credentials

### Redis Connection Issues

**Test Redis connection:**

```bash
# From host machine
redis-cli ping

# Check if Redis is accessible from Docker
docker run --rm redis:alpine redis-cli -h host.docker.internal ping
```

## Development Workflow

### 1. Make Code Changes

Edit files in `apps/auth-gateway/`

### 2. Rebuild and Redeploy

```bash
# Stop and remove old container
docker stop auth-gateway-local
docker rm auth-gateway-local

# Rebuild image
docker build -t auth-gateway:local .

# Run new container
./docker-run.ps1  # Windows
./docker-run.sh   # Linux/Mac
```

### 3. Quick Restart (No Code Changes)

```bash
docker restart auth-gateway-local
```

## Production Considerations

### Security

1. **Use strong secrets:**

```bash
# Generate secure random secret
openssl rand -base64 32
```

2. **Don't expose unnecessary ports:**

```bash
# Only expose to localhost
docker run -p 127.0.0.1:3004:3004 ...
```

3. **Use Docker secrets:**

```bash
# Create secret
echo "my-secret" | docker secret create session_secret -

# Use in container
docker run --secret session_secret ...
```

### Resource Limits

```bash
docker run -d \
  --name auth-gateway-local \
  --memory="512m" \
  --cpus="1.0" \
  -p 3004:3004 \
  ...
```

### Health Checks

The Dockerfile includes a health check. View status:

```bash
docker inspect --format='{{.State.Health.Status}}' auth-gateway-local
```

### Logging

Configure log rotation:

```bash
docker run -d \
  --name auth-gateway-local \
  --log-driver=json-file \
  --log-opt max-size=10m \
  --log-opt max-file=3 \
  ...
```

## Cleanup

### Remove Container and Image

```bash
# Stop and remove container
docker stop auth-gateway-local
docker rm auth-gateway-local

# Remove image
docker rmi auth-gateway:local
```

### Clean Docker System

```bash
# Remove unused containers
docker container prune

# Remove unused images
docker image prune

# Remove everything unused
docker system prune -a
```

## Integration Testing

### Test with curl

```bash
# Health check
curl http://localhost:3004/api/health

# Login page
curl http://localhost:3004/login

# API endpoint (example)
curl -X POST http://localhost:3004/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password"}'
```

### Test with Browser

- Login: http://localhost:3004/login
- Health: http://localhost:3004/api/health
- Forgot Password: http://localhost:3004/forgot-password

## Monitoring

### View Real-time Logs

```bash
docker logs -f auth-gateway-local
```

### Monitor Resource Usage

```bash
docker stats auth-gateway-local
```

### Inspect Container

```bash
docker inspect auth-gateway-local
```

## Backup and Export

### Export Container

```bash
docker export auth-gateway-local > auth-gateway-backup.tar
```

### Save Image

```bash
docker save auth-gateway:local > auth-gateway-image.tar
```

### Load Image

```bash
docker load < auth-gateway-image.tar
```

## Support

For issues:

1. Check logs: `docker logs auth-gateway-local`
2. Verify environment variables
3. Test database connectivity
4. Review this documentation
5. Contact development team

## Quick Reference

```bash
# Build
docker build -t auth-gateway:local .

# Run
./docker-run.ps1  # Windows
./docker-run.sh   # Linux/Mac

# Logs
docker logs -f auth-gateway-local

# Stop
docker stop auth-gateway-local

# Start
docker start auth-gateway-local

# Remove
docker rm -f auth-gateway-local

# Health
curl http://localhost:3004/api/health
```
