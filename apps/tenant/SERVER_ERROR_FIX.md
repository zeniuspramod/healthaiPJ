# Server Error Fix - Tenant Portal Access Issue

## Problem Identified

You're getting a "Server error - There is a problem with the server configuration" when accessing `http://localhost:3004` with user `pramod.joshi@zeniusit.com`.

## Root Cause

**Port Configuration Mismatch:**
- You're accessing: `http://localhost:3004` 
- But tenant portal runs on: `http://localhost:3001`
- Port 3004 is configured as AUTH_GATEWAY_URL, not the tenant portal

## Solution

### Step 1: Access the Correct URL
Instead of `http://localhost:3004`, use:
```
http://localhost:3001
```

### Step 2: Start the Tenant Portal Server
Make sure the tenant portal is running on the correct port:

```bash
cd healthai-platform/apps/tenant
npm run dev
```

This should start the server on port 3001.

### Step 3: Verify Environment Configuration
The `.env` file shows:
- `PORT=3001` - Tenant portal port
- `NEXT_PUBLIC_AUTH_GATEWAY_URL="http://localhost:3004"` - Auth gateway (different service)
- `NEXT_PUBLIC_TENANT_PORTAL_URL="http://localhost:3001"` - Correct tenant portal URL

## Expected Flow

1. **Access**: `http://localhost:3001`
2. **Redirect**: Should redirect to `/login` (if not authenticated)
3. **Login**: Use `pramod.joshi@zeniusit.com` with password
4. **Dashboard**: Should redirect to `/dashboard` with consistent CSS styling

## CSS Styling Status

✅ **COMPLETED**: CSS alignment between tenant portal and diagnostic portal
- Login page uses auth gateway design pattern
- Consistent gradient background and glass morphism
- Brand colors: Orange #FF6B35, Teal #4ECDC4
- Dashboard layout matches other portals

## Quick Test Commands

```bash
# 1. Start tenant portal
cd healthai-platform/apps/tenant
npm run dev

# 2. Access in browser
# http://localhost:3001

# 3. Login with
# Email: pramod.joshi@zeniusit.com
# Password: [use reset script if needed]
```

## Port Reference

| Service | Port | URL |
|---------|------|-----|
| Super Admin Portal | 3000 | http://localhost:3000 |
| **Tenant Portal** | **3001** | **http://localhost:3001** |
| Patient Portal | 3002 | http://localhost:3002 |
| Diagnostic Portal | 3003 | http://localhost:3003 |
| Auth Gateway | 3004 | http://localhost:3004 |

## Next Steps

1. Access `http://localhost:3001` instead of `http://localhost:3004`
2. Verify the tenant portal server is running
3. Test login with the correct user credentials
4. Confirm dashboard loads with consistent styling