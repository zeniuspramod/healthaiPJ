# Auth Gateway Docker Deployment Guide

This guide explains how to deploy the Auth Gateway application using Docker.

## Prerequisites

- Docker installed (version 20.10 or higher)
- Docker Compose (optional, for full stack deployment)
- PostgreSQL database accessible
- Redis instance (optional but recommended)

## Quick Start

### Option 1: Using Deployment Script (Recommended)

**Linux/Mac:**

```bash
chmod +x docker/deploy-auth-gateway.sh
./docker/deploy-auth-gateway.sh
```

**Windows (PowerShell):**

```powershell
.\docker\deploy-auth-gateway.ps1
```

### Option 2: Manual Docker Commands

1. **Build the image:**

```bash
docker build -f docker/Dockerfile.auth-gateway -t healthai-auth-gateway:latest .
```

2. **Run the container:**

```bash
docker run -d \
  --name healthai-auth-gateway \
  -p 3004:3004 \
  -e NODE_ENV=production \
  -e PORT=3004 \
  -e MANAGEMENT_DATABASE_URL="your_database_url" \
  -e SESSION_SECRET="your_session_secret" \
  -e REDIS_HOST="redis" \
  -e REDIS_PORT="6379" \
  -e NEXTAUTH_SECRET="your_nextauth_secret" \
  -e NEXTAUTH_URL="http://localhost:3004" \
  -e JWT_SECRET="your_jwt_secret" \
  --restart unless-stopped \
  healthai-auth-gateway:latest
```

### Option 3: Using Docker Compose (Full Stack)

Deploy the entire platform including auth-gateway:

```bash
docker-compose -f docker-compose.qa.yml up -d auth-gateway
```

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Database
MANAGEMENT_DATABASE_URL=postgresql://user:password@host:5432/database?schema=public

# Session & Auth
SESSION_SECRET=your-secure-session-secret-min-32-chars
NEXTAUTH_SECRET=your-secure-nextauth-secret-min-32-chars
NEXTAUTH_URL=http://localhost:3004
JWT_SECRET=your-secure-jwt-secret-base64-32-bytes

# Redis (Optional)
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_URL=redis://localhost:6379

# Portal URLs
NEXT_PUBLIC_SUPER_ADMIN_URL=http://localhost:3000
NEXT_PUBLIC_TENANT_URL=http://localhost:3001
NEXT_PUBLIC_PATIENT_URL=http://localhost:3002
NEXT_PUBLIC_DIAGNOSTIC_URL=http://localhost:3003
```

## Verification

### 1. Check Container Status

```bash
docker ps --filter name=healthai-auth-gateway
```

### 2. View Logs

```bash
docker logs -f healthai-auth-gateway
```

### 3. Health Check

```bash
curl http://localhost:3004/api/health
```

Expected response:

```json
{
  "status": "healthy",
  "service": "auth-gateway",
  "timestamp": "2026-01-19T...",
  "uptime": 123.45
}
```

### 4. Test Login Page

Open in browser: http://localhost:3004/login

## Container Management

### Stop Container

```bash
docker stop healthai-auth-gateway
```

### Start Container

```bash
docker start healthai-auth-gateway
```

### Restart Container

```bash
docker restart healthai-auth-gateway
```

### Remove Container

```bash
docker stop healthai-auth-gateway
docker rm healthai-auth-gateway
```

### View Container Stats

```bash
docker stats healthai-auth-gateway
```

## Networking

### Create Docker Network (if not exists)

```bash
docker network create healthai-network
```

### Connect to Network

```bash
docker network connect healthai-network healthai-auth-gateway
```

## Troubleshooting

### Container Won't Start

1. Check logs: `docker logs healthai-auth-gateway`
2. Verify environment variables are set correctly
3. Ensure database is accessible
4. Check port 3004 is not already in use

### Database Connection Issues

1. Verify `MANAGEMENT_DATABASE_URL` is correct
2. Ensure database is running and accessible
3. Check network connectivity between containers
4. Verify database schema exists

### Health Check Failing

1. Check if application is running: `docker logs healthai-auth-gateway`
2. Verify port 3004 is accessible
3. Check if Next.js server started successfully
4. Review application logs for errors

### Redis Connection Issues

1. Verify Redis is running: `docker ps --filter name=redis`
2. Check `REDIS_HOST` and `REDIS_PORT` environment variables
3. Ensure Redis is on the same Docker network
4. Test Redis connection: `redis-cli -h localhost ping`

## Production Deployment

### Security Considerations

1. **Use Strong Secrets:**
   - Generate secure random strings for all secrets
   - Never use default or example secrets in production
   - Rotate secrets regularly

2. **Database Security:**
   - Use SSL/TLS for database connections
   - Restrict database access by IP
   - Use strong database passwords

3. **Network Security:**
   - Use Docker networks to isolate services
   - Don't expose unnecessary ports
   - Use reverse proxy (nginx/traefik) for SSL termination

4. **Environment Variables:**
   - Use Docker secrets or external secret management
   - Never commit `.env` files to version control
   - Use different secrets for each environment

### Performance Optimization

1. **Resource Limits:**

```bash
docker run -d \
  --name healthai-auth-gateway \
  --memory="512m" \
  --cpus="1.0" \
  ...
```

2. **Health Checks:**

```bash
docker run -d \
  --name healthai-auth-gateway \
  --health-cmd="curl -f http://localhost:3004/api/health || exit 1" \
  --health-interval=30s \
  --health-timeout=3s \
  --health-retries=3 \
  ...
```

3. **Logging:**

```bash
docker run -d \
  --name healthai-auth-gateway \
  --log-driver=json-file \
  --log-opt max-size=10m \
  --log-opt max-file=3 \
  ...
```

## Monitoring

### Prometheus Metrics (if enabled)

```bash
curl http://localhost:3004/api/metrics
```

### Application Logs

```bash
# Follow logs
docker logs -f healthai-auth-gateway

# Last 100 lines
docker logs --tail 100 healthai-auth-gateway

# Logs since timestamp
docker logs --since 2026-01-19T12:00:00 healthai-auth-gateway
```

## Backup and Recovery

### Backup Container Configuration

```bash
docker inspect healthai-auth-gateway > auth-gateway-config.json
```

### Export Container

```bash
docker export healthai-auth-gateway > auth-gateway-backup.tar
```

### Save Image

```bash
docker save healthai-auth-gateway:latest > auth-gateway-image.tar
```

## Updates and Maintenance

### Update to Latest Version

```bash
# Pull latest code
git pull origin main

# Rebuild image
docker build -f docker/Dockerfile.auth-gateway -t healthai-auth-gateway:latest .

# Stop and remove old container
docker stop healthai-auth-gateway
docker rm healthai-auth-gateway

# Start new container
./docker/deploy-auth-gateway.sh
```

### Rolling Update (Zero Downtime)

```bash
# Start new container on different port
docker run -d --name healthai-auth-gateway-new -p 3005:3004 ...

# Test new container
curl http://localhost:3005/api/health

# Update load balancer to point to new container
# Then remove old container
docker stop healthai-auth-gateway
docker rm healthai-auth-gateway

# Rename new container
docker rename healthai-auth-gateway-new healthai-auth-gateway
```

## Support

For issues or questions:

- Check logs: `docker logs healthai-auth-gateway`
- Review this documentation
- Check Docker and application status
- Contact development team

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)
- [PostgreSQL Docker](https://hub.docker.com/_/postgres)
- [Redis Docker](https://hub.docker.com/_/redis)
