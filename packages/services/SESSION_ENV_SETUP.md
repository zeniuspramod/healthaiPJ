# Session Management - Environment Variables

## Required Variables

Add these to your `.env` file for each portal:

### Redis Configuration
```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

### Session Expiry (in seconds)

**Super Admin Portal:**
```env
SESSION_SUPER_ADMIN_ACCESS_EXPIRY=900       # 15 minutes
SESSION_SUPER_ADMIN_REFRESH_EXPIRY=604800  # 7 days
SESSION_SUPER_ADMIN_MAX_CONCURRENT=3
```

**Tenant Portal:**
```env
SESSION_TENANT_ACCESS_EXPIRY=1800          # 30 minutes
SESSION_TENANT_REFRESH_EXPIRY=604800       # 7 days
SESSION_TENANT_MAX_CONCURRENT=5
```

**Patient Portal:**
```env
SESSION_PATIENT_ACCESS_EXPIRY=3600         # 1 hour
SESSION_PATIENT_REFRESH_EXPIRY=2592000     # 30 days
SESSION_PATIENT_MAX_CONCURRENT=3
```

**Diagnostic Center Portal:**
```env
SESSION_DIAGNOSTIC_ACCESS_EXPIRY=1800      # 30 minutes
SESSION_DIAGNOSTIC_REFRESH_EXPIRY=604800   # 7 days
SESSION_DIAGNOSTIC_MAX_CONCURRENT=5
```

### Security Features
```env
SESSION_ENABLE_DEVICE_TRACKING=true
SESSION_ENABLE_IP_VALIDATION=false
```

## Redis Setup

### Local Development (Windows)

1. **Install Redis using Chocolatey:**
   ```powershell
   choco install redis-64
   ```

2. **Start Redis:**
   ```powershell
   redis-server
   ```

3. **Test Connection:**
   ```powershell
   redis-cli ping
   # Should return: PONG
   ```

### Local Development (macOS)

1. **Install Redis using Homebrew:**
   ```bash
   brew install redis
   ```

2. **Start Redis:**
   ```bash
   brew services start redis
   ```

3. **Test Connection:**
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

### Local Development (Linux)

1. **Install Redis:**
   ```bash
   sudo apt-get install redis-server
   ```

2. **Start Redis:**
   ```bash
   sudo systemctl start redis
   ```

3. **Test Connection:**
   ```bash
   redis-cli ping
   # Should return: PONG
   ```

### Production (Cloud)

**Recommended Services:**
- **AWS ElastiCache** - Redis managed service
- **Azure Cache for Redis** - Microsoft's managed Redis
- **Redis Cloud** - Redis Labs managed service
- **Upstash** - Serverless Redis

**Configuration:**
```env
REDIS_HOST=your-redis-instance.cloud.com
REDIS_PORT=6379
REDIS_PASSWORD=your-secure-password
REDIS_DB=0
```

## Session Configuration Values

### Access Token Expiry
- **Super Admin:** 15 minutes (high security)
- **Tenant:** 30 minutes (staff convenience)
- **Patient:** 1 hour (patient convenience)
- **Diagnostic:** 30 minutes (staff convenience)

### Refresh Token Expiry
- **Super Admin:** 7 days
- **Tenant:** 7 days
- **Patient:** 30 days (longer for patient convenience)
- **Diagnostic:** 7 days

### Concurrent Sessions
- **Super Admin:** 3 (limited for security)
- **Tenant:** 5 (multiple devices for staff)
- **Patient:** 3 (phone, tablet, computer)
- **Diagnostic:** 5 (multiple devices for staff)

## Testing

Test Redis connection in your application:

```typescript
import { testRedisConnection } from '@healthai/services'

const isConnected = await testRedisConnection()
console.log('Redis connected:', isConnected)
```

## Troubleshooting

### Redis Connection Failed

**Error:** `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Solution:**
1. Check if Redis is running: `redis-cli ping`
2. Verify REDIS_HOST and REDIS_PORT in .env
3. Check firewall settings

### Session Not Persisting

**Possible Causes:**
1. Redis not running
2. Session expiry too short
3. Browser blocking cookies

**Debug:**
```typescript
import { getRedisClient } from '@healthai/services'

const redis = getRedisClient()
const keys = await redis.keys('session:*')
console.log('Active sessions:', keys.length)
```

### High Memory Usage

**Solution:**
- Reduce session expiry times
- Implement session cleanup job
- Monitor Redis memory: `redis-cli info memory`
