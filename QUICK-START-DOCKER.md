# Quick Start - Docker Deployment

## Deploy Auth Gateway

```powershell
# From root directory
.\deploy-auth-gateway.ps1
```

Choose option 1 for Auth Gateway only, or option 2 for full platform.

## Access

- Auth Gateway: http://localhost:3004/login
- Health Check: http://localhost:3004/api/health

## View Logs

```powershell
docker logs -f healthai-auth-gateway-qa
```

## Stop Services

```powershell
docker-compose -f docker-compose.qa.yml stop
```

## Full Documentation

See `AUTH-GATEWAY-DOCKER-SOLUTION.md` for complete guide.
