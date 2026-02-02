# Contract Review Checkpoint

**Purpose:** Validate API contract before implementation begins

**When:** After AI extracts contract from UI mockup, before scaffolding

**Time Required:** 10-15 minutes

---

## Review Checklist

### 1. API Endpoints ✅

- [ ] **RESTful conventions followed**
  - GET for retrieval
  - POST for creation
  - PUT/PATCH for updates
  - DELETE for removal

- [ ] **URL structure correct**
  - Format: `/api/v1/{resource}/{id?}/{sub-resource?}`
  - Versioned under `/api/v1/`
  - Resource names plural (e.g., `/patients` not `/patient`)

- [ ] **HTTP methods appropriate**
  - Idempotent operations use idempotent methods
  - Safe operations use safe methods

**Example:**

```typescript
✅ GET /api/v1/patients?page=1&limit=10
✅ POST /api/v1/patients
✅ PUT /api/v1/patients/{id}
✅ DELETE /api/v1/patients/{id}

❌ GET /api/v1/patient/list
❌ POST /api/v1/patients/{id}/update
```

---

### 2. Request Format ✅

- [ ] **Query parameters defined**
  - Pagination: `page`, `limit`
  - Filtering: Clear filter parameters
  - Sorting: `sortBy`, `order`
  - Search: `search` parameter

- [ ] **Request body structure**
  - JSON format
  - Required fields marked
  - Optional fields marked
  - Nested objects properly structured

- [ ] **Validation rules specified**
  - Field types defined
  - Min/max lengths
  - Format requirements (email, phone, date)
  - Business rules documented

**Example:**

```typescript
// ✅ Good request body definition
{
  "firstName": "string (required, 1-50 chars)",
  "lastName": "string (required, 1-50 chars)",
  "dateOfBirth": "date (required, not in future)",
  "phone": "string (required, E.164 format)",
  "email": "string (optional, valid email)",
  "gender": "enum (required, male|female|other|prefer_not_to_say)"
}
```

---

### 3. Response Format ✅

- [ ] **Success responses defined**
  - Single resource format
  - List format with pagination
  - Creation response includes ID
  - Update response includes updated data
  - Delete response confirms deletion

- [ ] **Error responses defined**
  - 400: Validation errors with details
  - 401: Unauthorized
  - 403: Forbidden
  - 404: Not found
  - 409: Conflict
  - 500: Internal server error

- [ ] **Pagination structure**
  - `data` array
  - `pagination` object with page, limit, total, totalPages
  - Default limit: 10 records
  - Pagination controls always shown

**Example:**

```typescript
// ✅ Good list response
{
  "data": [...],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 150,
    "totalPages": 15,
    "hasNext": true,
    "hasPrev": false
  }
}
```

---

### 4. Business Logic ✅

- [ ] **Dental-specific requirements captured**
  - Tooth numbers (1-32)
  - Procedure codes (ADA codes)
  - Operatory assignments
  - Provider specialties

- [ ] **Workflow requirements clear**
  - Appointment scheduling rules
  - Treatment plan approval flow
  - Insurance verification steps
  - Patient check-in process

- [ ] **Data relationships defined**
  - Patient → Appointments
  - Patient → ToothCharts
  - Appointment → Procedures
  - TreatmentPlan → Procedures

**Example:**

```typescript
// ✅ Dental-specific fields captured
{
  "appointmentType": "cleaning | exam | treatment | emergency",
  "procedureCodes": ["D0120", "D0274"],
  "toothNumbers": [8, 9],
  "operatoryId": "op-1",
  "duration": 60
}
```

---

### 5. Security & Authorization ✅

- [ ] **Authentication required**
  - All endpoints require auth (except public routes)
  - Bearer token authentication

- [ ] **Authorization rules defined**
  - Role-based access control
  - Tenant isolation enforced
  - Resource ownership verified

- [ ] **Sensitive data handling**
  - PII properly protected
  - PHI compliance (HIPAA)
  - Audit logging for sensitive operations

**Example:**

```typescript
// ✅ Authorization rules clear
DELETE /api/v1/patients/{id}
- Requires: admin role
- Enforces: tenantId isolation
- Logs: deletion action with user ID
```

---

### 6. Performance Considerations ✅

- [ ] **Pagination implemented**
  - Default limit: 10 records
  - Max limit: 100 records
  - Cursor-based for large datasets

- [ ] **Filtering optimized**
  - Indexed fields used for filters
  - Complex filters documented
  - Search performance considered

- [ ] **Response size reasonable**
  - Field selection supported
  - Nested data limited
  - Large fields (images) excluded by default

**Example:**

```typescript
// ✅ Performance-friendly
GET /api/v1/patients?page=1&limit=10&fields=id,firstName,lastName

// ❌ Performance issue
GET /api/v1/patients  // Returns all patients with all fields
```

---

### 7. UI/UX Alignment ✅

- [ ] **Contract matches UI mockup**
  - All UI elements have data source
  - All user actions have API endpoint
  - Loading states considered
  - Error states handled

- [ ] **User workflows supported**
  - Multi-step processes clear
  - Validation feedback immediate
  - Success confirmations defined

- [ ] **Accessibility requirements**
  - Error messages descriptive
  - Success messages clear
  - Loading indicators specified

**Example:**

```typescript
// ✅ UI workflow supported
1. User clicks "Create Patient"
   → POST /api/v1/patients

2. Validation error
   → 400 response with field-specific errors
   → UI shows errors next to fields

3. Success
   → 201 response with patient ID
   → UI redirects to patient detail page
```

---

## Common Issues to Check

### Issue 1: Missing Tenant Isolation

```typescript
// ❌ Bad: No tenant filtering
GET / api / v1 / patients;

// ✅ Good: Tenant from auth context
GET / api / v1 / patients;
// Implementation filters by user.tenantId automatically
```

### Issue 2: Inconsistent Naming

```typescript
// ❌ Bad: Inconsistent field names
{ "first_name": "John", "lastName": "Doe" }

// ✅ Good: Consistent camelCase
{ "firstName": "John", "lastName": "Doe" }
```

### Issue 3: Missing Validation

```typescript
// ❌ Bad: No validation rules
{ "phone": "string" }

// ✅ Good: Clear validation
{ "phone": "string (E.164 format, e.g., +1234567890)" }
```

### Issue 4: Unclear Error Responses

```typescript
// ❌ Bad: Generic error
{ "error": "Invalid input" }

// ✅ Good: Specific errors
{
  "error": "Validation error",
  "details": [
    { "field": "phone", "message": "Invalid phone number format" }
  ]
}
```

---

## Approval Criteria

**Contract is approved when:**

1. ✅ All checklist items reviewed
2. ✅ No critical issues found
3. ✅ Business logic matches requirements
4. ✅ Security requirements met
5. ✅ Performance considerations addressed
6. ✅ UI/UX alignment verified

**If issues found:**

- Document issues clearly
- Provide specific feedback
- Request contract revision
- Re-review after changes

---

## Feedback Template

```markdown
## Contract Review Feedback

**Feature:** [Feature Name]
**Reviewer:** [Your Name]
**Date:** [Date]

### Approved ✅ / Needs Revision ❌

### Issues Found:

1. [Issue description]
   - Location: [Endpoint/field]
   - Severity: Critical / Major / Minor
   - Suggestion: [How to fix]

2. [Issue description]
   ...

### Questions:

1. [Question about unclear requirement]
2. [Question about business logic]

### Suggestions:

1. [Optional improvement]
2. [Nice-to-have feature]

### Approval:

- [ ] Approved as-is
- [ ] Approved with minor changes
- [ ] Needs revision
```

---

## Next Steps

**If Approved:**

1. AI generates backend scaffold
2. AI generates frontend scaffold
3. Proceed to Scaffold Review Checkpoint

**If Needs Revision:**

1. AI revises contract based on feedback
2. Re-submit for review
3. Repeat until approved

---

## Tips for Effective Review

1. **Focus on contract, not implementation**
   - Don't worry about how it's built
   - Focus on what it does

2. **Think about edge cases**
   - What if patient doesn't exist?
   - What if appointment conflicts?
   - What if validation fails?

3. **Consider user experience**
   - Is error feedback helpful?
   - Are success messages clear?
   - Is loading state handled?

4. **Verify dental-specific requirements**
   - Are tooth numbers validated?
   - Are procedure codes correct?
   - Are operatories handled?

5. **Check isolation**
   - No cross-domain data access
   - Tenant isolation enforced
   - Proper database context used

---

## Resources

- API Standards: `.kiro/steering/api-standards.md`
- Dental Workflows: `.kiro/steering/dental-workflows.md`
- Dental Isolation: `.kiro/steering/dental-isolation.md`

---

**Remember:** This checkpoint prevents implementation issues. Take time to review thoroughly!
