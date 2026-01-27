# Auth Gateway Template Compliance - Design

## 1. Executive Summary

### 1.1 Analysis Overview

This document provides a comprehensive analysis of the auth-gateway portal's compliance with platform template standards. The analysis covers API routes, React components, validation schemas, and service layer architecture.

### 1.2 Key Findings

**Current State:**

- ✅ Auth-gateway uses services from `@healthai/services` (good separation)
- ✅ Components use `@healthai/ui` package (template compliant)
- ⚠️ API routes have custom rate limiting instead of `withRateLimit`
- ⚠️ API routes missing proper section structure and JSDoc
- ⚠️ Validation schemas are inline instead of organized
- ❌ No local service layer (relies entirely on shared services)

**Compliance Score:**

- API Routes: 60% compliant
- Components: 85% compliant
- Validation: 50% compliant
- Service Layer: N/A (uses shared services only)

## 2. Detailed Analysis

### 2.1 API Route Analysis

#### 2.1.1 `/api/auth/login/route.ts`

**Current Implementation:**

```typescript
export async function POST(req: NextRequest) {
  // Custom rate limiter
  const loginRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60000 });

  // Inline validation
  const loginSchema = z.object({
    email: z.string().email(),
    password: z.string().min(1),
  });

  // Business logic mixed in route
  const resolution = await resolver.resolveUser(email, password);
  // ... more logic
}
```

**Template Violations:**

| Violation                 | Severity | Description                                                      |
| ------------------------- | -------- | ---------------------------------------------------------------- |
| Missing Section Structure | High     | No clear 4-section organization                                  |
| Custom Rate Limiting      | Medium   | Uses `RateLimiter` class instead of `withRateLimit` wrapper      |
| Missing JSDoc             | Medium   | No comprehensive route documentation                             |
| Inline Schema             | Low      | Schema defined in route file instead of separate validation file |
| Missing Type Definitions  | Low      | No `RouteContext` type for consistency                           |

**Recommended Refactoring:**

```typescript
// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================
const LoginRequestSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================
/**
 * POST /api/auth/login
 *
 * Description: Authenticate user and create cross-portal session
 *
 * Authentication: Not Required (this is the login endpoint)
 * Authorization: Public
 *
 * Request:
 * - Body: { email: string, password: string }
 *
 * Response:
 * - 200: Login successful with redirect URL
 * - 400: Validation error
 * - 401: Invalid credentials
 * - 429: Rate limit exceeded
 * - 500: Server error
 *
 * Rate Limit: 5 requests per minute per IP
 */
async function loginHandler(req: NextRequest): Promise<NextResponse> {
  // Implementation
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================
export const POST = withRateLimit(loginHandler, {
  maxRequests: 5,
  windowMs: 60 * 1000,
  keyGenerator: (req) => {
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
      req.headers.get("x-real-ip") ||
      "unknown";
    return ip;
  },
});
```

#### 2.1.2 `/api/auth/logout/route.ts`

**Current Implementation:**

```typescript
export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get("auth_token")?.value;
    if (token) {
      await CrossPortalSessionService.revokeSession(token);
    }
    // ... response
  } catch (error) {
    // ... error handling
  }
}
```

**Template Violations:**

| Violation                 | Severity | Description                          |
| ------------------------- | -------- | ------------------------------------ |
| No Rate Limiting          | Critical | Logout endpoint not rate limited     |
| Missing Section Structure | High     | No clear 4-section organization      |
| Missing JSDoc             | Medium   | No comprehensive route documentation |
| CORS Headers in Route     | Low      | CORS logic should be in middleware   |

**Recommended Refactoring:**

- Add rate limiting (even for logout to prevent abuse)
- Extract CORS headers to middleware
- Add proper JSDoc documentation
- Follow 4-section structure

#### 2.1.3 `/api/auth/activate/route.ts`

**Current Implementation:**

```typescript
export async function POST(req: NextRequest) {
    // Custom rate limiter
    const activateRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60000 })

    // No validation schema
    const { token, email, password, tenantId } = body

    // Multiple service calls
    await AdministratorProvisioningService.activateAdmin(...)
    await AuthIdentityService.updateIdentity(...)
    await VerificationTokenService.markAsUsed(...)
}
```

**Template Violations:**

| Violation                 | Severity | Description                                         |
| ------------------------- | -------- | --------------------------------------------------- |
| No Validation Schema      | Critical | No Zod schema for request validation                |
| Custom Rate Limiting      | Medium   | Uses `RateLimiter` class instead of `withRateLimit` |
| Missing Section Structure | High     | No clear 4-section organization                     |
| Missing JSDoc             | Medium   | No comprehensive route documentation                |
| Complex Business Logic    | Medium   | Multiple service orchestration in route             |

**Recommended Refactoring:**

- Create `ActivateAccountSchema` validation
- Use `withRateLimit` wrapper
- Consider extracting orchestration to service layer
- Add proper JSDoc documentation

#### 2.1.4 `/api/internal/validate/route.ts`

**Current Implementation:**

```typescript
export async function GET(req: NextRequest) {
  // Token extraction logic
  const authHeader = req.headers.get("Authorization");
  let token =
    authHeader?.replace("Bearer ", "") || req.cookies.get("auth_token")?.value;

  // Manual cookie parsing fallback
  if (!token) {
    const cookieHeader = req.headers.get("cookie");
    // ... manual parsing
  }

  // Session validation
  const session = await sessionService.validateSession(token);
}
```

**Template Violations:**

| Violation                 | Severity | Description                                |
| ------------------------- | -------- | ------------------------------------------ |
| No Rate Limiting          | Critical | Internal endpoint not rate limited         |
| Missing Section Structure | High     | No clear 4-section organization            |
| Missing JSDoc             | Medium   | No comprehensive route documentation       |
| Complex Token Extraction  | Low      | Manual cookie parsing should be abstracted |

### 2.2 Component Analysis

#### 2.2.1 `components/AuthCard.tsx`

**Current Implementation:**

```typescript
export function AuthCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("w-full max-w-md bg-white/10 ...", className)}>
      {children}
    </div>
  );
}
```

**Template Compliance:**

- ✅ Uses `cn` utility from `@healthai/ui`
- ✅ Simple, focused component
- ⚠️ Missing TypeScript interface for props
- ⚠️ Missing JSDoc comments
- ⚠️ Not following 8-section structure (but acceptable for simple components)

**Severity:** Low (simple presentational component)

#### 2.2.2 `components/MfaVerifyForm.tsx`

**Current Implementation:**

```typescript
export function MfaVerifyForm({
  identityId,
  maskedPhone,
  mfaMethod,
  onVerifySuccess,
  onCancel,
}: MfaVerifyFormProps) {
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MfaFormData>({
    resolver: zodResolver(mfaSchema),
  });

  // ... implementation
}
```

**Template Compliance:**

- ✅ Uses `@healthai/ui` components (Button, Input, Label)
- ✅ Uses lucide-react icons
- ✅ Has proper TypeScript types
- ✅ Has loading and error states
- ✅ Uses Zod validation
- ⚠️ Missing JSDoc comments
- ⚠️ Not following 8-section structure exactly

**Severity:** Low (mostly compliant, minor improvements needed)

### 2.3 Validation Schema Analysis

**Current State:**

- Validation schemas are defined inline in route files
- No centralized validation file
- Schemas are simple but not organized

**Template Violations:**

| Violation                   | Severity | Description                                     |
| --------------------------- | -------- | ----------------------------------------------- |
| No Centralized Validation   | High     | Schemas scattered across route files            |
| Missing Field-Level Schemas | Medium   | No reusable field validators                    |
| Missing Error Messages      | Medium   | Some schemas lack descriptive errors            |
| No Type Inference Pattern   | Low      | Not consistently using `z.infer<typeof Schema>` |

**Recommended Structure:**

```
apps/auth-gateway/
  lib/
    validation/
      auth-schemas.ts       # Login, logout, activate schemas
      mfa-schemas.ts        # MFA verification schemas
      password-schemas.ts   # Password reset schemas
```

### 2.4 Service Layer Analysis

**Current State:**

- Auth-gateway has NO local service layer
- All business logic delegated to `@healthai/services`:
  - `UserResolverService`
  - `CrossPortalSessionService`
  - `AuthIdentityService`
  - `VerificationTokenService`
  - `AdministratorProvisioningService`

**Assessment:**

- ✅ Good separation of concerns (using shared services)
- ✅ No database operations in routes
- ✅ Reusable business logic
- ⚠️ Some orchestration logic in routes (could be extracted)

**Recommendation:**

- Auth-gateway does NOT need a local service layer
- Shared services are appropriate for authentication
- Consider creating an `AuthOrchestrationService` if orchestration becomes complex

## 3. Architecture Decisions

### 3.1 Rate Limiting Strategy

**Decision:** Migrate from custom `RateLimiter` class to `withRateLimit` wrapper

**Rationale:**

- Consistency with platform templates
- Centralized rate limiting configuration
- Easier to test and maintain

**Implementation:**

```typescript
// Current (custom)
const loginRateLimiter = new RateLimiter({ maxRequests: 5, windowMs: 60000 });
const rateLimit = loginRateLimiter.check(ip);

// Proposed (template compliant)
export const POST = withRateLimit(loginHandler, {
  maxRequests: 5,
  windowMs: 60 * 1000,
  keyGenerator: (req) => extractIp(req),
});
```

### 3.2 Validation Organization

**Decision:** Create centralized validation files in `lib/validation/`

**Rationale:**

- Reusability across routes
- Easier to maintain and test
- Follows validation-template.ts pattern

**Structure:**

```
apps/auth-gateway/lib/validation/
  ├── auth-schemas.ts       # Login, logout, activate
  ├── mfa-schemas.ts        # MFA verification
  ├── password-schemas.ts   # Password reset/forgot
  └── index.ts              # Re-exports
```

### 3.3 Service Layer Decision

**Decision:** Do NOT create local service layer for auth-gateway

**Rationale:**

- Auth-gateway is a thin authentication proxy
- Business logic properly lives in `@healthai/services`
- Creating local services would duplicate logic
- Current architecture is appropriate

**Exception:**

- If orchestration logic becomes complex (>50 lines in route), extract to `AuthOrchestrationService`

### 3.4 Component Structure

**Decision:** Keep components simple, don't over-engineer

**Rationale:**

- Auth-gateway has minimal UI (login, MFA, password reset)
- Components are already mostly compliant
- Focus on API route compliance first

**Minor Improvements:**

- Add JSDoc comments
- Extract inline types to interfaces
- Add section comments for clarity

## 4. Refactoring Plan

### 4.1 Priority 1: Critical (Security & Stability)

#### Task 1.1: Add Rate Limiting to All Routes

- `/api/internal/validate` - Add rate limiting
- `/api/auth/logout` - Add rate limiting
- All other routes - Migrate to `withRateLimit`

**Impact:** Prevents abuse and DoS attacks

#### Task 1.2: Add Validation Schemas

- `/api/auth/activate` - Create `ActivateAccountSchema`
- `/api/auth/reset-password` - Create `ResetPasswordSchema`
- `/api/auth/forgot-password` - Create `ForgotPasswordSchema`

**Impact:** Prevents invalid data from reaching business logic

### 4.2 Priority 2: High (Maintainability)

#### Task 2.1: Organize Validation Schemas

- Create `lib/validation/` directory
- Extract all inline schemas
- Add field-level reusable validators
- Add comprehensive error messages

**Impact:** Easier to maintain and test validation logic

#### Task 2.2: Add JSDoc to All Routes

- Document all API endpoints
- Add request/response examples
- Document authentication requirements
- Document rate limits

**Impact:** Better developer experience and documentation

#### Task 2.3: Restructure Routes to Follow Template

- Add 4-section structure to all routes
- Organize code consistently
- Add section comments

**Impact:** Consistent codebase, easier to navigate

### 4.3 Priority 3: Medium (Code Quality)

#### Task 3.1: Add JSDoc to Components

- Document all component props
- Add usage examples
- Document component purpose

**Impact:** Better component documentation

#### Task 3.2: Extract Helper Functions

- Token extraction logic
- IP extraction logic
- Phone masking logic

**Impact:** Reusable utilities, cleaner code

### 4.4 Priority 4: Low (Nice to Have)

#### Task 4.1: Add Type Definitions

- Create `RouteContext` types
- Create response type interfaces
- Use consistent type patterns

**Impact:** Better TypeScript support

#### Task 4.2: Improve Error Messages

- Standardize error response format
- Add error codes
- Improve user-facing messages

**Impact:** Better error handling and debugging

## 5. Implementation Guidelines

### 5.1 File-by-File Approach

- Refactor one route at a time
- Test after each change
- Maintain backward compatibility

### 5.2 Testing Strategy

- Manual testing of authentication flows
- Verify rate limiting works
- Verify validation catches invalid inputs
- Test error scenarios

### 5.3 Rollback Plan

- Keep git history clean (one commit per file)
- Test in development environment first
- Have rollback procedure documented

## 6. Compliance Checklist

### 6.1 API Route Compliance

- [ ] Section 1: Validation schemas defined
- [ ] Section 2: Types defined (if needed)
- [ ] Section 3: Handler function complete
- [ ] Section 4: Exported with rate limiting
- [ ] Authentication check present (if required)
- [ ] Input validation present
- [ ] Service layer used (NO raw DB)
- [ ] Error handling complete
- [ ] JSDoc comments complete
- [ ] No business logic in handler
- [ ] No raw database queries

### 6.2 Component Compliance

- [ ] Section 1: Type definitions complete
- [ ] Section 2: Component definition complete
- [ ] Section 3: State management implemented
- [ ] Section 4: Side effects (if needed)
- [ ] Section 5: Event handlers implemented
- [ ] Section 6: Helper functions (if needed)
- [ ] Section 7: Render logic complete
- [ ] Section 8: Export statement
- [ ] Uses @healthai/ui components
- [ ] No custom UI components
- [ ] TypeScript strict mode
- [ ] Proper error handling
- [ ] Loading states
- [ ] Accessibility (labels, aria-\*)
- [ ] Responsive design (Tailwind)

### 6.3 Validation Compliance

- [ ] Section 1: Field-level schemas defined
- [ ] Section 2: Create schema complete
- [ ] Section 3: Update schema complete (if applicable)
- [ ] Section 4: Filter schema complete (if applicable)
- [ ] Section 5: Nested schemas (if needed)
- [ ] Section 6: Helper functions included
- [ ] Section 7: Custom validators (if needed)
- [ ] All fields match expected types
- [ ] Clear error messages
- [ ] TypeScript types inferred
- [ ] No invented fields

## 7. Success Metrics

### 7.1 Quantitative Metrics

- 100% of API routes use `withRateLimit`
- 100% of API routes have validation schemas
- 100% of API routes have JSDoc comments
- 100% of routes follow 4-section structure
- 0 TypeScript errors
- 0 linting errors

### 7.2 Qualitative Metrics

- Code is easier to understand
- New developers can navigate codebase
- Consistent patterns across all routes
- Documentation is comprehensive

## 8. Correctness Properties

### Property 1: Rate Limiting Consistency

**Statement:** All public API endpoints must have rate limiting applied

**Validation:**

```typescript
// Test: Verify rate limiting on all routes
describe("Rate Limiting", () => {
  it("should rate limit login endpoint", async () => {
    // Make 6 requests in quick succession
    // 6th request should return 429
  });

  it("should rate limit validate endpoint", async () => {
    // Make requests exceeding limit
    // Should return 429
  });
});
```

### Property 2: Validation Completeness

**Statement:** All API endpoints must validate input before processing

**Validation:**

```typescript
// Test: Verify validation on all routes
describe("Input Validation", () => {
  it("should reject invalid email format", async () => {
    const response = await POST("/api/auth/login", {
      email: "invalid-email",
      password: "test",
    });
    expect(response.status).toBe(400);
  });

  it("should reject missing required fields", async () => {
    const response = await POST("/api/auth/activate", {
      token: "abc123",
      // missing email and password
    });
    expect(response.status).toBe(400);
  });
});
```

### Property 3: Error Handling Consistency

**Statement:** All API endpoints must return consistent error response format

**Validation:**

```typescript
// Test: Verify error response format
describe("Error Responses", () => {
  it("should return consistent error format", async () => {
    const response = await POST("/api/auth/login", {
      email: "invalid",
      password: "test",
    });
    const body = await response.json();
    expect(body).toHaveProperty("success", false);
    expect(body).toHaveProperty("error");
    expect(typeof body.error).toBe("string");
  });
});
```

### Property 4: JSDoc Completeness

**Statement:** All API routes must have comprehensive JSDoc documentation

**Validation:**

```typescript
// Manual verification checklist:
// - [ ] Route path documented
// - [ ] HTTP method documented
// - [ ] Description present
// - [ ] Authentication requirements documented
// - [ ] Request format documented
// - [ ] Response codes documented
// - [ ] Rate limit documented
```

## 9. Risk Analysis

### 9.1 High Risk Areas

- **Rate Limiting Changes:** Could break existing clients if not backward compatible
- **Validation Changes:** Could reject previously valid requests
- **Error Response Changes:** Could break client error handling

**Mitigation:**

- Test thoroughly in development
- Deploy to staging first
- Monitor error rates after deployment
- Have rollback plan ready

### 9.2 Medium Risk Areas

- **Code Restructuring:** Could introduce bugs if not careful
- **JSDoc Addition:** Low risk but time-consuming

**Mitigation:**

- Refactor one file at a time
- Test after each change
- Use TypeScript to catch errors

### 9.3 Low Risk Areas

- **Component JSDoc:** No functional changes
- **Type Definitions:** TypeScript will catch issues

## 10. Conclusion

The auth-gateway portal is **60-85% compliant** with platform templates. The main areas needing improvement are:

1. **API Route Structure** - Need to follow 4-section template
2. **Rate Limiting** - Migrate to `withRateLimit` wrapper
3. **Validation Organization** - Centralize schemas
4. **Documentation** - Add comprehensive JSDoc

The refactoring is **low-to-medium risk** and can be done incrementally. The service layer architecture is appropriate and does not need changes.

**Estimated Effort:** 2-3 days for full compliance
**Priority:** High (improves maintainability and security)
**Complexity:** Medium (mostly structural changes, no business logic changes)
