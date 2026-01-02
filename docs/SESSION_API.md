# Session Management API Reference

## Overview

Session management APIs for managing user sessions across all HealthAI portals.

---

## Super Admin Portal APIs

### List Active Sessions

**Endpoint:** `GET /api/auth/sessions`  
**Authentication:** Required  
**Portal:** Super Admin

**Description:** Returns all active sessions for the currently authenticated user.

**Response:**
```json
{
  "sessions": [
    {
      "id": "session_id",
      "sessionToken": "token_hash",
      "ipAddress": "192.168.1.1",
      "userAgent": "Mozilla/5.0...",
      "deviceFingerprint": null,
      "createdAt": "2025-12-31T12:00:00Z",
      "lastActivityAt": "2025-12-31T12:30:00Z",
      "expiresAt": "2025-12-31T12:15:00Z",
      "isCurrent": true
    }
  ]
}
```

**Status Codes:**
- `200` - Success
- `401` - Unauthorized
- `500` - Server error

---

### Revoke Session

**Endpoint:** `POST /api/auth/sessions/revoke`  
**Authentication:** Required  
**Portal:** Super Admin

**Description:** Revoke a specific session or all sessions for the current user.

**Request Body:**
```json
{
  "sessionId": "session_id_to_revoke",
  "revokeAll": false
}
```

**Parameters:**
- `sessionId` (string, optional) - ID of session to revoke
- `revokeAll` (boolean, optional) - Revoke all sessions except current

**Response (Single Session):**
```json
{
  "message": "Session revoked successfully"
}
```

**Response (All Sessions):**
```json
{
  "message": "Revoked 3 session(s)",
  "count": 3
}
```

**Status Codes:**
- `200` - Success
- `400` - Bad request (missing parameters)
- `401` - Unauthorized
- `500` - Server error

---

## Session Service Methods

### createSession

```typescript
createSession(params: CreateSessionParams): Promise<SessionData>
```

**Parameters:**
```typescript
{
  portal: 'super_admin' | 'tenant' | 'patient' | 'diagnostic_center',
  userId: string,
  tenantId?: string,
  ipAddress?: string,
  userAgent?: string,
  deviceFingerprint?: string
}
```

**Returns:** SessionData object

**Throws:** Error if session creation fails

---

### validateSession

```typescript
validateSession(
  sessionToken: string,
  portal: PortalType,
  tenantId?: string
): Promise<SessionData>
```

**Parameters:**
- `sessionToken` - Session token to validate
- `portal` - Portal type
- `tenantId` - Required for multi-tenant portals

**Returns:** SessionData if valid

**Throws:** Error if session invalid, expired, or revoked

---

### revokeSession

```typescript
revokeSession(
  sessionId: string,
  portal: PortalType,
  reason: string,
  tenantId?: string
): Promise<void>
```

**Parameters:**
- `sessionId` - Session ID to revoke
- `portal` - Portal type
- `reason` - Revocation reason
- `tenantId` - Required for multi-tenant portals

**Returns:** void

---

### revokeAllUserSessions

```typescript
revokeAllUserSessions(
  userId: string,
  portal: PortalType,
  reason: string,
  tenantId?: string
): Promise<number>
```

**Parameters:**
- `userId` - User ID
- `portal` - Portal type
- `reason` - Revocation reason
- `tenantId` - Required for multi-tenant portals

**Returns:** Number of sessions revoked

---

### refreshSession

```typescript
refreshSession(
  refreshToken: string,
  portal: PortalType,
  tenantId?: string
): Promise<SessionData>
```

**Parameters:**
- `refreshToken` - Refresh token
- `portal` - Portal type
- `tenantId` - Required for multi-tenant portals

**Returns:** New SessionData with updated tokens

**Throws:** Error if refresh token invalid

---

## Types

### SessionData

```typescript
interface SessionData {
  id: string
  userId: string
  tenantId?: string
  portal: PortalType
  sessionToken: string
  refreshToken?: string
  expiresAt: Date
  user: {
    id: string
    email: string
    firstName?: string
    lastName?: string
    name?: string
    role: string
    isActive: boolean
  }
}
```

### PortalType

```typescript
type PortalType = 'super_admin' | 'tenant' | 'patient' | 'diagnostic_center'
```

---

## Error Handling

All session methods throw errors with descriptive messages:

- `Session not found`
- `Session is inactive or revoked`
- `Session expired`
- `User account is inactive`
- `Invalid refresh token`
- `tenantId is required for [portal] portal`

**Example:**
```typescript
try {
  const session = await sessionService.validateSession(token, 'tenant', tenantId)
} catch (error) {
  console.error('Session validation failed:', error.message)
  // Handle error (e.g., redirect to login)
}
```

---

## Rate Limiting

Currently no rate limiting implemented. Consider adding:
- Login attempts: 5 per minute
- Session creation: 10 per minute
- Session validation: No limit (cached)

---

## Security Considerations

1. **Token Storage:** Session tokens stored in JWT, never in localStorage
2. **HTTPS Only:** All session APIs require HTTPS in production
3. **Token Rotation:** Refresh tokens rotated on use
4. **Revocation:** Sessions revoked on logout, user deactivation
5. **Expiry:** Short-lived access tokens, longer refresh tokens
6. **Audit Trail:** All session activities logged

---

## Examples

### Complete Login Flow

```typescript
// 1. Validate credentials
const user = await validateCredentials(email, password)

// 2. Create session
const sessionService = getSessionService()
const session = await sessionService.createSession({
  portal: 'super_admin',
  userId: user.id,
  ipAddress: req.ip,
  userAgent: req.headers['user-agent']
})

// 3. Return session token in JWT
return {
  id: user.id,
  email: user.email,
  sessionToken: session.sessionToken,
  refreshToken: session.refreshToken
}
```

### Session Validation Middleware

```typescript
async function validateSessionMiddleware(req, res, next) {
  const token = req.headers.authorization?.replace('Bearer ', '')
  
  try {
    const session = await sessionService.validateSession(
      token,
      'super_admin'
    )
    req.user = session.user
    next()
  } catch (error) {
    res.status(401).json({ error: 'Unauthorized' })
  }
}
```

### Logout Flow

```typescript
async function logout(sessionId: string) {
  await sessionService.revokeSession(
    sessionId,
    'super_admin',
    'user_logout'
  )
}
```
