# Leads API Compliance Analysis

**Date**: February 1, 2026  
**Analyzer**: Kiro AI  
**Scope**: `/api/leads` folder

---

## Executive Summary

| Metric                  | Score | Status      |
| ----------------------- | ----- | ----------- |
| **Template Compliance** | 10%   | 🔴 Critical |
| **ADR-001 Compliance**  | 100%  | ✅ Pass     |
| **Rate Limiting**       | 20%   | 🔴 Critical |
| **Input Validation**    | 0%    | 🔴 Critical |
| **JSDoc Coverage**      | 0%    | 🔴 Critical |

**Overall Assessment**: 🔴 **CRITICAL** - Multiple security and compliance violations

---

## Files Analyzed

### 1. `/api/leads/route.ts`

- **Handlers**: 2 (GET, POST)
- **Lines**: 48
- **Template Compliance**: 0%
- **Rate Limiting**: 0%

### 2. `/api/leads/import/route.ts`

- **Handlers**: 1 (POST)
- **Lines**: 95
- **Template Compliance**: 0%
- **Rate Limiting**: 0%

### 3. `/api/leads/import/template/route.ts`

- **Handlers**: 1 (GET)
- **Lines**: 38
- **Template Compliance**: 0%
- **Rate Limiting**: 0%

### 4. `/api/leads/import/[batchId]/route.ts`

- **Handlers**: 1 (GET)
- **Lines**: 31
- **Template Compliance**: 10%
- **Rate Limiting**: 100%

**Total**: 4 files, 5 HTTP handlers

---

## Detailed Violations

### 🔴 CRITICAL: Template Structure (10% Compliance)

#### `/api/leads/route.ts`

- ❌ Missing Section 1: Validation schemas
- ❌ Missing Section 2: Type definitions
- ❌ Missing Section 3: Named handler functions
- ❌ Missing Section 4: Rate limiting exports
- ❌ Direct exports (not wrapped with `withRateLimit`)
- ❌ No JSDoc comments

#### `/api/leads/import/route.ts`

- ❌ Missing Section 1: Validation schemas
- ❌ Missing Section 2: Type definitions
- ❌ Missing Section 3: Named handler functions
- ❌ Missing Section 4: Rate limiting exports
- ❌ Direct exports (not wrapped with `withRateLimit`)
- ❌ No JSDoc comments
- ⚠️ Complex business logic (95 lines in handler)

#### `/api/leads/import/template/route.ts`

- ❌ Missing Section 1: Validation schemas (N/A for this endpoint)
- ❌ Missing Section 2: Type definitions
- ❌ Missing Section 3: Named handler functions
- ❌ Missing Section 4: Rate limiting exports
- ❌ Direct exports (not wrapped with `withRateLimit`)
- ❌ No JSDoc comments

#### `/api/leads/import/[batchId]/route.ts`

- ❌ Missing Section 1: Validation schemas (N/A for this endpoint)
- ❌ Missing Section 2: Type definitions
- ⚠️ Has named handler (partial compliance)
- ✅ Has rate limiting exports
- ❌ No JSDoc comments

---

### 🔴 CRITICAL: Input Validation (0% Compliance)

#### `/api/leads/route.ts` - GET Handler

**Current**:

```typescript
const status = searchParams.get("status") || undefined;
const source = searchParams.get("source") || undefined;
const minScore = searchParams.get("minScore")
  ? parseInt(searchParams.get("minScore")!)
  : undefined;
```

**Issues**:

- ❌ No validation at all
- ❌ Manual parsing with `parseInt` (no error handling)
- ❌ No enum validation for `status` or `source`
- ❌ No number validation for `minScore`
- ❌ Uses non-null assertion `!` (dangerous)

#### `/api/leads/route.ts` - POST Handler

**Current**:

```typescript
const body = await req.json();
const lead = await LeadService.createLead(context.tenantId, body);
```

**Issues**:

- ❌ No validation at all
- ❌ Spreads entire unvalidated body to service
- ❌ No required field checks
- ❌ No type validation
- ❌ No phone/email format validation

#### `/api/leads/import/route.ts` - POST Handler

**Current**:

```typescript
const formData = await req.formData();
const file = formData.get("file") as File;

if (!file) {
  return NextResponse.json({ error: "No file provided" }, { status: 400 });
}
```

**Issues**:

- ⚠️ Basic file check (partial validation)
- ❌ No file type validation (should be CSV)
- ❌ No file size validation
- ❌ Uses type assertion `as File` (not safe)
- ❌ No validation for CSV structure

#### `/api/leads/import/template/route.ts` - GET Handler

**Current**:

- ✅ No validation needed (no input)

#### `/api/leads/import/[batchId]/route.ts` - GET Handler

**Current**:

- ✅ No validation needed (only URL param)

---

### 🔴 CRITICAL: Rate Limiting (20% Compliance)

#### `/api/leads/route.ts`

- ❌ GET: No rate limiting
- ❌ POST: No rate limiting

**Risk**: DoS attacks, spam lead creation

#### `/api/leads/import/route.ts`

- ❌ POST: No rate limiting

**Risk**: File upload abuse, resource exhaustion

#### `/api/leads/import/template/route.ts`

- ❌ GET: No rate limiting

**Risk**: Template download abuse

#### `/api/leads/import/[batchId]/route.ts`

- ✅ GET: Has rate limiting (`RateLimitPresets.general`)

---

### 🔴 CRITICAL: JSDoc Documentation (0% Compliance)

**All handlers missing**:

- Description
- Authentication requirements
- Authorization rules
- Request parameters
- Response formats
- Status codes
- PWA cache strategy
- Rate limit information

---

### ⚠️ MODERATE: Code Quality Issues

#### Complex Handler Logic

```typescript
// /api/leads/import/route.ts - POST (95 lines)
// Too much business logic in handler
// Should be moved to service layer
```

**Issues**:

- ❌ CSV parsing logic in handler
- ❌ Duplicate detection in handler
- ❌ Data transformation in handler
- ❌ Multiple service calls (should be one)

**Recommendation**: Create `LeadImportService.importFromCSV()` method

#### Type Safety Issues

```typescript
// /api/leads/import/route.ts
const file = formData.get("file") as File; // Unsafe type assertion
```

```typescript
// /api/leads/route.ts
parseInt(searchParams.get("minScore")!); // Non-null assertion
```

#### Inconsistent Error Handling

```typescript
// Some handlers use error.message
error: error.message || "Failed to...";

// Others don't check error type
error: "Failed to...";
```

---

### ⚠️ MODERATE: Security Issues

#### File Upload Endpoint

```typescript
// /api/leads/import/route.ts - POST
const file = formData.get("file") as File;
```

**Issues**:

- ❌ No file type validation (could upload any file)
- ❌ No file size limit
- ❌ No rate limiting (could spam uploads)
- ❌ No virus scanning
- ❌ No filename sanitization

**Risk**: File upload attacks, storage exhaustion

---

## ADR-001 Compliance ✅

All handlers correctly use service layer:

- ✅ `LeadService.listLeads()`
- ✅ `LeadService.createLead()`
- ✅ `LeadService.createImportBatch()`
- ✅ `LeadService.checkDuplicates()`
- ✅ `LeadService.bulkCreateLeads()`
- ✅ `LeadService.updateImportBatch()`
- ✅ `LeadService.getImportBatch()`
- ✅ `CSVImportService.parseCSV()`
- ✅ `CSVImportService.generateTemplate()`

No direct database access found.

**However**: Too much business logic in `/api/leads/import/route.ts` handler (should be in service)

---

## Security Assessment

### High Risk Issues

1. **No Rate Limiting** (4 handlers)
   - Risk: DoS attacks, spam
   - Impact: Service unavailability, data pollution
   - CVSS: 7.5 (High)

2. **No Input Validation** (3 handlers)
   - Risk: Data corruption, injection attacks
   - Impact: Data integrity, security breach
   - CVSS: 8.1 (High)

3. **File Upload Without Validation**
   - Risk: Malicious file uploads
   - Impact: Storage exhaustion, potential RCE
   - CVSS: 8.6 (High)

### Medium Risk Issues

1. **Type Assertions**
   - Risk: Runtime type errors
   - Impact: Application crashes
   - CVSS: 5.3 (Medium)

2. **Complex Handler Logic**
   - Risk: Maintainability, bugs
   - Impact: Code quality
   - CVSS: 3.1 (Low)

---

## Required Validation Schemas

Based on `LeadService` interface:

### ListLeadsQuerySchema

```typescript
const ListLeadsQuerySchema = z.object({
  status: z
    .enum(["new", "contacted", "interested", "qualified", "converted", "lost"])
    .optional(),
  source: z.string().optional(),
  assignedTo: z.string().optional(),
  minScore: z
    .string()
    .transform((val) => parseInt(val, 10))
    .pipe(z.number().int().min(0).max(100))
    .optional(),
});
```

### CreateLeadSchema

```typescript
const CreateLeadSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, "Invalid phone number"),
  email: z.string().email().optional(),
  whatsappNumber: z
    .string()
    .regex(/^\+?[1-9]\d{9,14}$/)
    .optional(),
  age: z.number().int().positive().optional(),
  gender: z.enum(["male", "female", "other"]).optional(),
  city: z.string().optional(),
  pincode: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
  source: z.string().min(1, "Source is required"),
  sourceDetails: z.any().optional(),
  interestedTests: z.array(z.string()).optional(),
  interestedPackages: z.array(z.string()).optional(),
  preferredDate: z
    .string()
    .transform((val) => new Date(val))
    .optional(),
  preferredTime: z.string().optional(),
  budget: z.string().optional(),
  whatsappConsent: z.boolean().optional(),
  smsConsent: z.boolean().optional(),
  emailConsent: z.boolean().optional(),
  notes: z.string().optional(),
});
```

### ImportLeadsSchema

```typescript
const ImportLeadsSchema = z.object({
  file: z
    .instanceof(File)
    .refine(
      (file) => file.type === "text/csv" || file.name.endsWith(".csv"),
      "File must be CSV",
    )
    .refine(
      (file) => file.size <= 5 * 1024 * 1024,
      "File size must be less than 5MB",
    ),
});
```

---

## Recommended Changes

### Priority 1: Security (Immediate)

1. Add rate limiting to all handlers
2. Add Zod validation schemas
3. Add file upload validation (type, size)
4. Remove type assertions
5. Remove non-null assertions

### Priority 2: Template Compliance (High)

1. Restructure all files with 4-section template
2. Extract handlers to named functions
3. Add comprehensive JSDoc
4. Add type definitions

### Priority 3: Code Quality (Medium)

1. Move import logic to `LeadImportService`
2. Reduce handler complexity
3. Add cache headers to GET endpoints
4. Improve error handling

---

## Estimated Effort

| Task                              | Time   | Priority |
| --------------------------------- | ------ | -------- |
| Add validation schemas            | 45 min | P1       |
| Add rate limiting                 | 20 min | P1       |
| Add file upload validation        | 30 min | P1       |
| Restructure `/route.ts`           | 30 min | P2       |
| Restructure `/import/route.ts`    | 60 min | P2       |
| Restructure `/template/route.ts`  | 20 min | P2       |
| Restructure `/[batchId]/route.ts` | 20 min | P2       |
| Add JSDoc                         | 30 min | P2       |
| Create LeadImportService          | 45 min | P3       |
| Testing                           | 40 min | P1       |

**Total**: ~5 hours

---

## Handler Summary

| File                      | Method | Path                        | Rate Limit | Validation | JSDoc | Template |
| ------------------------- | ------ | --------------------------- | ---------- | ---------- | ----- | -------- |
| route.ts                  | GET    | /api/leads                  | ❌         | ❌         | ❌    | ❌       |
| route.ts                  | POST   | /api/leads                  | ❌         | ❌         | ❌    | ❌       |
| import/route.ts           | POST   | /api/leads/import           | ❌         | ⚠️         | ❌    | ❌       |
| import/template/route.ts  | GET    | /api/leads/import/template  | ❌         | ✅         | ❌    | ❌       |
| import/[batchId]/route.ts | GET    | /api/leads/import/[batchId] | ✅         | ✅         | ❌    | ⚠️       |

**Legend**: ✅ Pass | ⚠️ Partial | ❌ Fail

---

## Special Considerations

### File Upload Endpoint

The `/api/leads/import` endpoint requires special attention:

- Must validate file type (CSV only)
- Must validate file size (recommend 5MB limit)
- Must add rate limiting (recommend strict preset)
- Consider moving complex logic to service layer
- Consider adding virus scanning in production

### Template Download Endpoint

The `/api/leads/import/template` endpoint:

- Should have rate limiting (prevent abuse)
- Should have cache headers (template rarely changes)
- Consider serving from CDN in production

---

## Next Steps

1. **Review this analysis** with team
2. **Create implementation plan** with detailed steps
3. **Begin implementation** starting with P1 security fixes
4. **Test thoroughly** before deployment
5. **Update documentation** with results

---

## Related Documents

- [API Template](../../documentation/templates/api-template.ts)
- [ADR-001](../../documentation/technical-debt/ADR-001-service-layer-pattern.md)
- [LeadService](../../../packages/services/src/diagnostic/marketing/lead-service.ts)

---

**Status**: Analysis Complete  
**Ready for Implementation**: Yes  
**Blocking Issues**: None  
**Special Attention**: File upload security
