# Session Management Guide

## Overview

HealthAI platform uses **database-backed session management** with Redis caching for secure, real-time authentication across all portals.

## Architecture

### Session Flow
1. User logs in → Credentials validated
2. SessionService creates database session
3. Session cached in Redis
4. Session token stored in JWT
5. Every request validates session in real-time
6. Logout revokes session in database

### Components

**SessionService** - Centralized session management  
**Portal Adapters** - Portal-specific session logic  
**Redis Client** - Session caching layer  
**Database Tables** - Persistent session storage  

## Portal Configurations

| Portal | Access Token | Refresh Token | Max Sessions |
|--------|--------------|---------------|--------------|
| Super Admin | 15 minutes | 7 days | 3 |
| Tenant | 30 minutes | 7 days | 5 |
| Patient | 1 hour | 30 days | 3 |
| Diagnostic | 30 minutes | 7 days | 5 |

## Usage

### Initialize Session Service

```typescript
import { initializeSessionService } from '@healthai/services'

// Call once at app startup
initializeSessionService()
```

### Create Session

```typescript
import { getSessionService } from '@healthai/services'

const sessionService = getSessionService()
const session = await sessionService.createSession({
  portal: 'super_admin',
  userId: user.id,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent']
})
```

### Validate Session

```typescript
const validSession = await sessionService.validateSession(
  sessionToken,
  'super_admin'
)
```

### Revoke Session

```typescript
await sessionService.revokeSession(
  sessionId,
  'super_admin',
  'user_logout'
)
```

## API Endpoints

### Super Admin Portal

**GET /api/auth/sessions**  
List all active sessions for current user

**POST /api/auth/sessions/revoke**  
Revoke specific session or all sessions

```json
{
  "sessionId": "session_id_here",
  "revokeAll": false
}
```

## Database Tables

### Sessions
- `super_admin_sessions` - Super Admin sessions
- `user_sessions` - Tenant/Patient/Diagnostic sessions

### Activities
- `super_admin_session_activities` - Super Admin activity log
- `user_session_activities` - User activity log

### Security
- `security_events` - Security event log

## Redis Keys

**Session Cache:** `session:{sessionToken}`  
**TTL:** Matches session expiry time

## Security Features

✅ Real-time session validation  
✅ Immediate access revocation  
✅ Concurrent session limits  
✅ IP address tracking  
✅ User agent tracking  
✅ Complete audit trail  
✅ Redis caching for performance  

## Troubleshooting

### Session Not Persisting
- Check database connection
- Verify Redis is running
- Review session expiry settings

### High Database Load
- Verify Redis caching is working
- Check cache hit rate
- Review session expiry times

### User Logged Out Immediately
- Check session in database
- Verify user is active
- Review browser cookies

## Environment Variables

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0
```

## Monitoring

**Key Metrics:**
- Session creation rate
- Cache hit rate (target: >95%)
- Validation speed (target: <5ms)
- Active sessions count

**Health Checks:**
- Redis connectivity
- Database connectivity
- Session validation performance
