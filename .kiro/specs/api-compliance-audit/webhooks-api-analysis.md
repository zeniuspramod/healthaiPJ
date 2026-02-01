# Webhooks API Compliance Analysis

**Date**: February 1, 2026  
**Analyzer**: Kiro AI  
**Scope**: `/api/voice/webhook` and `/api/whatsapp/webhook`

---

## Executive Summary

| Metric                  | Score | Status      |
| ----------------------- | ----- | ----------- |
| **Template Compliance** | 0%    | 🔴 Critical |
| **ADR-001 Compliance**  | 100%  | ✅ Pass     |
| **Rate Limiting**       | 0%    | 🔴 Critical |
| **Input Validation**    | 0%    | 🔴 Critical |
| **JSDoc Coverage**      | 10%   | 🔴 Critical |

**Overall Assessment**: 🔴 **CRITICAL** - Webhook endpoints have unique security requirements

---

## Files Analyzed

### 1. `/api/voice/webhook/route.ts`

- **Handlers**: 1 (POST)
- **Lines**: 89
- **Template Compliance**: 0%
- **Rate Limiting**: 0%
- **Type**: External webhook (Twilio)

### 2. `/api/whatsapp/webhook/route.ts`

- **Handlers**: 2 (POST, GET)
- **Lines**: 127
- **Template Compliance**: 0%
- **Rate Limiting**: 0%
- **Type**: External webhook (WhatsApp Business API)

**Total**: 2 files, 3 HTTP handlers

---

## Webhook-Specific Considerations

### What Makes Webhooks Different?

Webhooks are **external callbacks** from third-party services (Twilio, WhatsApp). They have unique requirements:

1. **No User Authentication**: Called by external services, not users
2. **Signature Verification**: Must verify requests are from legitimate source
3. **Rate Limiting Challenges**: Can't rate limit external services
4. **Idempotency**: Must handle duplicate deliveries
5. **Fast Response**: Must respond quickly (< 5 seconds)
6. **Specific Response Formats**: TwiML (XML), plain text, JSON

### Standard Template vs Webhook Template

| Aspect          | Standard API       | Webhook API                  |
| --------------- | ------------------ | ---------------------------- |
| Authentication  | User session/token | Signature verification       |
| Rate Limiting   | Per user/IP        | Per tenant/service           |
| Response Format | JSON               | Service-specific (XML, text) |
| Validation      | Request body       | Signature + body             |
| Error Handling  | JSON errors        | Service-specific             |

---

## Detailed Violations

### 🔴 CRITICAL: Template Structure (0% Compliance)

#### `/api/voice/webhook/route.ts`

- ❌ Missing Section 1: Validation schemas
- ❌ Missing Section 2: Type definitions
- ❌ Missing Section 3: Named handler functions
- ❌ Missing Section 4: Rate limiting exports
- ❌ Direct export (not wrapped)
- ❌ No JSDoc comments
- ❌ No signature verification (Twilio)

#### `/api/whatsapp/webhook/route.ts`

- ❌ Missing Section 1: Validation schemas
- ❌ Missing Section 2: Type definitions
- ❌ Missing Section 3: Named handler functions
- ❌ Missing Section 4: Rate limiting exports
- ❌ Direct exports (not wrapped)
- ⚠️ Partial JSDoc (only description)
- ❌ No signature verification (WhatsApp)

---

### 🔴 CRITICAL: Security Issues

#### 1. No Signature Verification (HIGH RISK)

**Voice Webhook**:

```typescript
export async function POST(req: NextRequest) {
  // No Twilio signature verification!
  // Anyone can call this endpoint
}
```

**Risk**: Attackers can spoof Twilio calls, trigger unauthorized voice sessions

**WhatsApp Webhook**:

```typescript
export async function POST(req: NextRequest) {
  // No WhatsApp signature verification!
  // Anyone can send fake messages
}
```

**Risk**: Attackers can inject fake messages, impersonate users

#### 2. No Rate Limiting (HIGH RISK)

Both webhooks have no rate limiting:

- Risk: DoS attacks from malicious actors
- Risk: Webhook flooding
- Risk: Resource exhaustion

#### 3. No Input Validation (MEDIUM RISK)

**Voice Webhook**:

```typescript
const calledTo = formData.get("To")?.toString();
const caller = formData.get("From")?.toString();
// No validation of phone number format
// No validation of required fields
```

**WhatsApp Webhook**:

```typescript
const message = messages[0];
// No validation of message structure
// No validation of phone number format
// No type checking
```

---

### 🔴 CRITICAL: Input Validation (0% Compliance)

#### Voice Webhook - POST Handler

**Current**:

```typescript
const formData = await req.formData();
const calledTo = formData.get("To")?.toString();
const caller = formData.get("From")?.toString();
```

**Issues**:

- ❌ No validation at all
- ❌ No phone number format validation
- ❌ No required field checks
- ❌ No Twilio signature verification
- ❌ Uses optional chaining without validation

#### WhatsApp Webhook - POST Handler

**Current**:

```typescript
const entry = body.entry?.[0];
const change = entry?.changes?.[0];
const value = change?.value;
const messages = value?.messages;
```

**Issues**:

- ❌ No validation at all
- ❌ Deep optional chaining (fragile)
- ❌ No type checking
- ❌ No WhatsApp signature verification
- ❌ No message format validation

#### WhatsApp Webhook - GET Handler

**Current**:

```typescript
const mode = req.nextUrl.searchParams.get('hub.mode')
const token = req.nextUrl.searchParams.get('hub.verify_token')
const challenge = req.nextUrl.searchParams.get('hub.challenge')

if (mode !== 'subscribe' || !token) {
    return NextResponse.json(...)
}
```

**Issues**:

- ⚠️ Basic validation (partial)
- ❌ No Zod schema
- ❌ Manual validation (error-prone)

---

### 🔴 CRITICAL: Rate Limiting (0% Compliance)

#### Voice Webhook

- ❌ POST: No rate limiting

**Risk**:

- Webhook flooding
- Unauthorized voice session creation
- Resource exhaustion

**Recommendation**: Rate limit per tenant (e.g., 100 calls/15min per tenant)

#### WhatsApp Webhook

- ❌ POST: No rate limiting
- ❌ GET: No rate limiting

**Risk**:

- Message flooding
- Verification endpoint abuse
- Resource exhaustion

**Recommendation**:

- POST: Rate limit per tenant (e.g., 1000 messages/15min per tenant)
- GET: Rate limit per IP (e.g., 10 verifications/15min)

---

### ⚠️ MODERATE: Code Quality Issues

#### Complex Logic in Handler

```typescript
// Voice webhook - 89 lines
// Too much logic: tenant lookup, agent verification, TwiML generation
```

#### Error Handling Inconsistency

```typescript
// Voice webhook returns XML errors
return new NextResponse(`<Response><Say>Error</Say></Response>`);

// WhatsApp webhook returns JSON errors
return NextResponse.json({ error: "Internal error" });
```

#### Type Safety Issues

```typescript
// WhatsApp webhook
const config = whatsappIntegration.config as any; // Dangerous!
```

---

## ADR-001 Compliance ✅

Both webhooks correctly use service layer:

- ✅ `AgentService.getMasterAgent()`
- ✅ `WhatsAppBotService.handleIncomingMessage()`
- ✅ `IntegrationConfigurationService.getIntegration()`

No direct database access found.

---

## Security Assessment

### Critical Issues

#### 1. No Signature Verification (CVSS: 9.1 - Critical)

- **Voice Webhook**: No Twilio signature verification
- **WhatsApp Webhook**: No WhatsApp signature verification
- **Risk**: Anyone can call these endpoints and trigger actions
- **Impact**: Unauthorized access, data manipulation, resource abuse

#### 2. No Rate Limiting (CVSS: 7.5 - High)

- **Risk**: DoS attacks, webhook flooding
- **Impact**: Service unavailability, resource exhaustion

#### 3. No Input Validation (CVSS: 6.5 - Medium)

- **Risk**: Malformed data, injection attacks
- **Impact**: Application crashes, data corruption

### Medium Risk Issues

1. **Type Assertions** (`as any`)
   - Risk: Runtime type errors
   - Impact: Application crashes

2. **Deep Optional Chaining**
   - Risk: Fragile code, unexpected undefined
   - Impact: Silent failures

---

## Required Changes

### Priority 1: Security (IMMEDIATE)

#### 1. Add Signature Verification

**Twilio Signature Verification**:

```typescript
import { validateRequest } from "twilio";

// Verify Twilio signature
const twilioSignature = req.headers.get("x-twilio-signature");
const url = req.url;
const params = Object.fromEntries(formData);

const isValid = validateRequest(
  process.env.TWILIO_AUTH_TOKEN!,
  twilioSignature!,
  url,
  params,
);

if (!isValid) {
  return new NextResponse("<Response><Say>Unauthorized</Say></Response>", {
    status: 401,
    headers: { "Content-Type": "text/xml" },
  });
}
```

**WhatsApp Signature Verification**:

```typescript
import crypto from "crypto";

// Verify WhatsApp signature
const signature = req.headers.get("x-hub-signature-256");
const body = await req.text();

const expectedSignature = crypto
  .createHmac("sha256", process.env.WHATSAPP_APP_SECRET!)
  .update(body)
  .digest("hex");

if (signature !== `sha256=${expectedSignature}`) {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
```

#### 2. Add Rate Limiting

**Webhook-Specific Rate Limiting**:

```typescript
// Rate limit per tenant for webhooks
const webhookRateLimit = {
  maxRequests: 100, // Per tenant
  windowMs: 15 * 60 * 1000,
  keyGenerator: (req) => {
    // Extract tenantId from request
    return `webhook:${tenantId}`;
  },
};
```

#### 3. Add Input Validation

**Voice Webhook Schema**:

```typescript
const TwilioWebhookSchema = z.object({
  To: z.string().regex(/^\+?[1-9]\d{9,14}$/),
  From: z.string().regex(/^\+?[1-9]\d{9,14}$/),
  CallSid: z.string(),
  AccountSid: z.string(),
  // ... other Twilio fields
});
```

**WhatsApp Webhook Schema**:

```typescript
const WhatsAppMessageSchema = z.object({
  entry: z.array(
    z.object({
      changes: z.array(
        z.object({
          value: z.object({
            messages: z.array(
              z.object({
                from: z.string(),
                id: z.string(),
                type: z.string(),
                text: z
                  .object({
                    body: z.string(),
                  })
                  .optional(),
                timestamp: z.string(),
              }),
            ),
          }),
        }),
      ),
    }),
  ),
});
```

---

### Priority 2: Template Compliance (HIGH)

1. Restructure with 4-section template (adapted for webhooks)
2. Extract handlers to named functions
3. Add comprehensive JSDoc
4. Add type definitions

---

### Priority 3: Code Quality (MEDIUM)

1. Remove `as any` type assertions
2. Improve error handling
3. Add idempotency checks
4. Add webhook retry logic

---

## Webhook-Specific Template

### Adapted Template for Webhooks

```typescript
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyWebhookSignature } from "@/lib/webhook-security";

// ============================================================================
// SECTION 1: VALIDATION SCHEMAS (Required)
// ============================================================================

const WebhookPayloadSchema = z.object({
  // Define webhook payload structure
});

// ============================================================================
// SECTION 2: TYPE DEFINITIONS (Required)
// ============================================================================

type WebhookPayload = z.infer<typeof WebhookPayloadSchema>;

// ============================================================================
// SECTION 3: HANDLER FUNCTION (Required)
// ============================================================================

/**
 * POST /api/[service]/webhook
 *
 * Description: Webhook endpoint for [Service]
 *
 * Authentication: Signature verification
 * Authorization: Valid [Service] signature
 *
 * Request:
 * - Headers: x-[service]-signature
 * - Body: [Service] webhook payload
 *
 * Response:
 * - 200: Success (service-specific format)
 * - 401: Invalid signature
 * - 400: Invalid payload
 * - 500: Server error
 *
 * PWA: No cache
 * Rate Limit: 100 requests per 15 minutes per tenant
 */
async function handleWebhook(req: NextRequest): Promise<NextResponse> {
  // ------------------------------------------------------------------------
  // Step 1: Signature Verification (Required for webhooks)
  // ------------------------------------------------------------------------
  const isValid = await verifyWebhookSignature(req);
  if (!isValid) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // ------------------------------------------------------------------------
  // Step 2: Extract and Validate Input (Required)
  // ------------------------------------------------------------------------
  try {
    const body = await req.json();
    const validation = WebhookPayloadSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid payload", details: validation.error.errors },
        { status: 400 },
      );
    }

    const data = validation.data;

    // ------------------------------------------------------------------------
    // Step 3: Call Service Layer (Required - NO raw DB queries)
    // ------------------------------------------------------------------------
    await ServiceName.handleWebhook(data);

    // ------------------------------------------------------------------------
    // Step 4: Return Response (Required)
    // ------------------------------------------------------------------------
    return NextResponse.json({ status: "ok" });
  } catch (error) {
    // ------------------------------------------------------------------------
    // Step 5: Error Handling (Required)
    // ------------------------------------------------------------------------
    console.error("[Webhook] Error:", error);
    return NextResponse.json({ error: "Internal error" }, { status: 500 });
  }
}

// ============================================================================
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// ============================================================================

export const POST = withRateLimit(handleWebhook, webhookRateLimitConfig);
```

---

## Estimated Effort

| Task                                | Time   | Priority |
| ----------------------------------- | ------ | -------- |
| Add Twilio signature verification   | 30 min | P1       |
| Add WhatsApp signature verification | 30 min | P1       |
| Add validation schemas              | 45 min | P1       |
| Add rate limiting                   | 30 min | P1       |
| Restructure voice webhook           | 45 min | P2       |
| Restructure whatsapp webhook        | 45 min | P2       |
| Add JSDoc                           | 30 min | P2       |
| Testing                             | 60 min | P1       |

**Total**: ~5 hours

---

## Handler Summary

| File             | Method | Path                  | Signature | Rate Limit | Validation | JSDoc | Template |
| ---------------- | ------ | --------------------- | --------- | ---------- | ---------- | ----- | -------- |
| voice/webhook    | POST   | /api/voice/webhook    | ❌        | ❌         | ❌         | ❌    | ❌       |
| whatsapp/webhook | POST   | /api/whatsapp/webhook | ❌        | ❌         | ❌         | ⚠️    | ❌       |
| whatsapp/webhook | GET    | /api/whatsapp/webhook | ❌        | ❌         | ⚠️         | ⚠️    | ❌       |

**Legend**: ✅ Pass | ⚠️ Partial | ❌ Fail

---

## Special Webhook Considerations

### 1. Idempotency

Webhooks may be delivered multiple times. Implement idempotency:

```typescript
// Check if webhook already processed
const processed = await checkWebhookProcessed(webhookId);
if (processed) {
  return NextResponse.json({ status: "already_processed" });
}
```

### 2. Async Processing

Webhooks should respond quickly (< 5 seconds):

```typescript
// Queue for async processing
await queueWebhookProcessing(data);
return NextResponse.json({ status: "queued" });
```

### 3. Retry Logic

Handle webhook retries from services:

```typescript
// Check retry count
const retryCount = parseInt(req.headers.get("x-retry-count") || "0");
if (retryCount > 3) {
  // Log and alert
}
```

---

## Next Steps

1. **Review this analysis** with team
2. **Prioritize signature verification** (CRITICAL)
3. **Create implementation plan** with detailed steps
4. **Begin implementation** starting with P1 security fixes
5. **Test thoroughly** with actual webhook calls
6. **Update documentation** with results

---

## Related Documents

- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)
- [Twilio Signature Verification](https://www.twilio.com/docs/usage/security#validating-requests)
- [WhatsApp Signature Verification](https://developers.facebook.com/docs/graph-api/webhooks/getting-started#verification-requests)

---

**Status**: Analysis Complete  
**Ready for Implementation**: Yes  
**Blocking Issues**: None  
**Special Attention**: Signature verification is CRITICAL
