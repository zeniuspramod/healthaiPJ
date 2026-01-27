# Auth Gateway - Quick Reference

## 🚀 Quick Start

```powershell
# Deploy
.\deploy-auth-gateway-auto.ps1

# Test
.\test-auth-gateway.ps1

# Access
http://localhost:3004/login
```

## 📋 Common Commands

### View Logs

```powershell
docker logs -f healthai-auth-gateway-qa
```

### Check Status

```powershell
docker ps --filter name=healthai
```

### Restart

```powershell
docker restart healthai-auth-gateway-qa
```

### Stop All

```powershell
docker-compose -f docker-compose.qa.yml stop
```

### Start All

```powershell
docker-compose -f docker-compose.qa.yml start
```

### Remove All

```powershell
docker-compose -f docker-compose.qa.yml down
```

## 🔗 Access Points

- **Login**: http://localhost:3004/login
- **Health**: http://localhost:3004/api/health
- **Activate**: http://localhost:3004/activate
- **Forgot Password**: http://localhost:3004/forgot-password

## 🐛 Troubleshooting

### Container Not Running

```powershell
docker ps -a --filter name=healthai-auth-gateway-qa
docker logs healthai-auth-gateway-qa
docker start healthai-auth-gateway-qa
```

### Port Already in Use

```powershell
netstat -ano | findstr :3004
taskkill /PID <PID> /F
```

### Database Issues

```powershell
docker logs healthai-postgres-qa
docker restart healthai-postgres-qa
```

## 📚 Documentation

- **Testing Guide**: `AUTH-GATEWAY-TESTING-GUIDE.md`
- **Deployment Success**: `AUTH-GATEWAY-DEPLOYMENT-SUCCESS.md`
- **Test Results**: `TESTING-RESULTS.md`
- **Build Instructions**: `apps/auth-gateway/BUILD-INSTRUCTIONS.md`

## ✅ Test Results

All tests passing! Application is fully functional.

- ✅ Container Running
- ✅ Health Endpoint (200 OK)
- ✅ All Pages Accessible
- ✅ Database Connected
- ✅ Redis Connected
- ✅ No Application Errors
