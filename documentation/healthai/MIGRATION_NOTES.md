# Migration Notes

## Next.js 16 Proxy Migration

### Date: January 2026

### Change: middleware.ts → proxy.ts

**Reason**: Next.js 16 deprecated the `middleware.ts` convention in favor of `proxy.ts`.

**Warning Message**:
```
⚠ The "middleware" file convention is deprecated. Please use "proxy" instead.
Learn more: https://nextjs.org/docs/messages/middleware-to-proxy
```

### Changes Made

1. **Deleted**: `apps/healthai/middleware.ts`
2. **Created**: `apps/healthai/proxy.ts`

### Functionality Preserved

All functionality from `middleware.ts` has been preserved in `proxy.ts`:

- ✅ HTTPS enforcement in production
- ✅ Security headers (X-Frame-Options, X-Content-Type-Options, etc.)
- ✅ Request logging in development
- ✅ Same matcher configuration

### Code Comparison

**Before (middleware.ts)**:
```typescript
export function middleware(request: NextRequest) {
  // ... implementation
}

export const config = {
  matcher: [/* ... */]
}
```

**After (proxy.ts)**:
```typescript
export default async function proxy(request: NextRequest) {
  // ... same implementation
}

export const config = {
  matcher: [/* ... */]
}
```

### Key Differences

1. **Export**: Changed from named export `middleware` to default export `proxy`
2. **Async**: Made function explicitly async (best practice)
3. **File name**: `middleware.ts` → `proxy.ts`

### Verification

- ✅ Build successful without warnings
- ✅ No TypeScript errors
- ✅ All security headers still applied
- ✅ HTTPS enforcement still works

### Related Files Updated

- `SECURITY.md` - Updated references from middleware to proxy
- `SECURITY_IMPLEMENTATION_SUMMARY.md` - Added migration note

### References

- [Next.js Proxy Documentation](https://nextjs.org/docs/messages/middleware-to-proxy)
- Other portals using proxy.ts:
  - `apps/super-admin/proxy.ts`
  - `apps/diagnostic-center/proxy.ts`
  - `apps/tenant/proxy.ts`
  - `apps/patient/proxy.ts`

### Notes

The HealthAI portal (auth-gateway) uses a custom proxy implementation instead of `createAuthGatewayProxy` from `@healthai/proxy` because:

1. It's primarily a public marketing site
2. Most routes don't require authentication
3. It needs custom HTTPS enforcement and security headers
4. It doesn't need role-based access control for most pages

Other portals (super-admin, diagnostic-center, tenant, patient) use `createAuthGatewayProxy` because they require authentication for all non-public routes.
