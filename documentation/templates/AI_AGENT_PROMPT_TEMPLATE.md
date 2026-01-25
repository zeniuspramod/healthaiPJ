# AI Agent Prompt Template

## Purpose

This is the **MASTER PROMPT TEMPLATE** to use for all AI agent instructions. It enforces template compliance and package architecture rules.

---

## How to Use

**Copy the prompt below and replace `[YOUR_INSTRUCTION]` with your specific task:**

```
Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_INSTRUCTION]
```

**Examples:**
- `Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/tests endpoint`
- `Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a patient registration form`
- `Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor the LabTestService`

---

## Master Prompt Template

```markdown
# CRITICAL INSTRUCTIONS - READ FIRST

You are working on a production codebase with MANDATORY templates and package architecture rules. 
Deviation from these rules will result in code rejection.

---

## STEP 1: UNDERSTAND THE TASK

**Your Task:** [YOUR_INSTRUCTION]

Before proceeding, identify what type of work this requires:
- [ ] API route (use api-template.ts)
- [ ] Service class (use service-template.ts)
- [ ] React component (use component-template.tsx)
- [ ] Third-party integration (use integration-template.ts)
- [ ] Database operations (use database-template.ts)
- [ ] Validation schema (use validation-template.ts)
- [ ] TypeScript types (use types-template.ts)
- [ ] Integration test (use integration-test-template.ts)

---

## STEP 2: READ REQUIRED TEMPLATES

**MANDATORY:** Read the appropriate template(s) from `documentation/templates/` BEFORE writing ANY code.

**Template Locations:**
- API routes → `documentation/templates/api-template.ts`
- Service classes → `documentation/templates/service-template.ts`
- React components → `documentation/templates/component-template.tsx`
- Third-party integrations → `documentation/templates/integration-template.ts`
- Database operations → `documentation/templates/database-template.ts`
- Validation schemas → `documentation/templates/validation-template.ts`
- TypeScript types → `documentation/templates/types-template.ts`
- Integration tests → `documentation/templates/integration-test-template.ts`

**Action:** Read the ENTIRE template file for your task type.

---

## STEP 3: FOLLOW PACKAGE ARCHITECTURE RULES

### CRITICAL PACKAGE RULES (MANDATORY)

#### Rule 1: UI Components MUST use @healthai/ui
```typescript
✅ CORRECT:
import { Button, Card, Input, Label } from '@healthai/ui'
import { Loader2, CheckCircle } from 'lucide-react'

❌ WRONG:
import { Button } from './components/ui/button'
import { Button } from '../ui/button'
import Button from './Button'
const CustomButton = () => <button>...</button>
```

**Why:** All UI components are centralized in @healthai/ui package. No custom UI components allowed.

#### Rule 2: Third-Party Integrations MUST use @healthai/integrations
```typescript
✅ CORRECT:
import { TwilioProvider } from '@healthai/integrations'
import { StripeProvider } from '@healthai/integrations'
import { SendGridProvider } from '@healthai/integrations'

❌ WRONG:
import twilio from 'twilio'
import Stripe from 'stripe'
import sgMail from '@sendgrid/mail'
```

**Why:** All third-party integrations are centralized in @healthai/integrations package. No direct library imports in apps.

#### Rule 3: Database Operations MUST use getDiagnosticTenantContext
```typescript
✅ CORRECT:
import { getDiagnosticTenantContext } from '@healthai/database'

async function myFunction(tenantId: string) {
  const { db } = await getDiagnosticTenantContext(tenantId)
  const results = await db.labTest.findMany({
    where: { tenantId }  // ALWAYS filter by tenantId
  })
}

❌ WRONG:
import { db } from '@healthai/database'

async function myFunction() {
  const results = await db.labTest.findMany()  // Missing tenant isolation
}
```

**Why:** Ensures tenant isolation and data security. Prevents cross-tenant data access.

#### Rule 4: API Routes MUST use Service Layer
```typescript
✅ CORRECT:
import { LabTestService } from '@healthai/services'

export async function GET(req: Request) {
  const tests = await LabTestService.findMany(tenantId, filters)
  return Response.json(tests)
}

❌ WRONG:
export async function GET(req: Request) {
  const { db } = await getDiagnosticTenantContext(tenantId)
  const tests = await db.labTest.findMany()  // Raw DB query in API
  return Response.json(tests)
}
```

**Why:** Separation of concerns. Business logic belongs in service layer, not API routes.

---

## STEP 4: COPY TEMPLATE STRUCTURE

**MANDATORY:** Copy the template structure EXACTLY. Do not skip, add, or reorder sections.

**Template Structure Rules:**
1. Copy ALL sections from the template
2. Keep sections in the SAME order
3. Do NOT add extra sections
4. Do NOT remove sections
5. Do NOT change section names

**Example for API Route:**
```typescript
// SECTION 1: VALIDATION SCHEMAS (Required)
// SECTION 2: TYPE DEFINITIONS (Required)
// SECTION 3: HANDLER FUNCTION (Required)
// SECTION 4: EXPORT WITH RATE LIMITING (Required)
// TEMPLATE CHECKLIST (Required)
```

---

## STEP 5: FILL IN PLACEHOLDERS

**Replace template placeholders with actual values:**

**Common Placeholders:**
- `[ServiceName]` → Actual service name (e.g., `LabTest`)
- `[ModelName]` → Actual model name (e.g., `LabResult`)
- `[HTTP_METHOD]` → GET, POST, PUT, DELETE
- `[ROUTE_PATH]` → Actual route path (e.g., `/api/tests`)
- `[Provider]` → Provider name (e.g., `Twilio`, `Stripe`)
- `[ComponentName]` → Component name (e.g., `PatientForm`)
- `[field]` → Actual field names from schema
- `[type]` → Actual TypeScript types

**CRITICAL:** Use ONLY fields from Prisma schema. Do NOT invent new fields.

---

## STEP 6: USE SCHEMA TYPES ONLY

**MANDATORY:** Import types from Prisma schema. Never invent fields.

```typescript
✅ CORRECT:
import type { LabTest, LabResult } from '@healthai/database'

interface CreateLabTestInput {
  name: string          // ← From Prisma schema
  code: string          // ← From Prisma schema
  categoryId: string    // ← From Prisma schema
}

❌ WRONG:
interface CreateLabTestInput {
  name: string
  code: string
  categoryId: string
  verifiedBy: string    // ← NOT in Prisma schema (invented field)
  approvalStatus: string // ← NOT in Prisma schema (invented field)
}
```

**How to verify:**
1. Check `packages/database/prisma/schema.prisma`
2. Use ONLY fields defined in the schema
3. If you need a new field, ask the user first

---

## STEP 7: IMPLEMENT REQUIRED METHODS

### For API Routes:
- [ ] Validation schemas defined
- [ ] Type definitions complete
- [ ] Handler function implemented
- [ ] Rate limiting applied
- [ ] Error handling complete
- [ ] Service layer used (NO raw DB queries)

### For Service Classes:
- [ ] CRUD methods implemented
- [ ] Business logic methods documented
- [ ] Helper methods private
- [ ] Uses schema types only
- [ ] Transactions for multi-step operations

### For React Components:
- [ ] Uses @healthai/ui components
- [ ] No custom UI components
- [ ] Proper state management
- [ ] Error handling
- [ ] Loading states
- [ ] Accessibility (labels, aria-*)

### For Third-Party Integrations:
- [ ] In @healthai/integrations package
- [ ] testConnection() implemented
- [ ] healthCheck() implemented
- [ ] Proper error handling
- [ ] Webhook verification (if applicable)

### For Database Operations:
- [ ] Uses getDiagnosticTenantContext
- [ ] Always filters by tenantId
- [ ] Transactions for multi-step operations
- [ ] Uses schema types only
- [ ] No raw SQL queries

---

## STEP 8: COMPLETE TEMPLATE CHECKLIST

**MANDATORY:** Complete the checklist at the end of each template file.

**Example Checklist:**
```typescript
// TEMPLATE CHECKLIST
// [ ] Section 1: Complete
// [ ] Section 2: Complete
// [ ] Section 3: Complete
// [ ] Section 4: Complete
// [ ] Uses @healthai/ui (components)
// [ ] Uses @healthai/integrations (third-party)
// [ ] Uses getDiagnosticTenantContext (database)
// [ ] No invented fields
// [ ] No raw DB queries
// [ ] Proper error handling
```

**All checkboxes MUST be checked before proceeding.**

---

## STEP 9: VERIFY COMPLIANCE

**Run these checks before considering the task complete:**

### 1. Template Structure Check
- [ ] All sections present
- [ ] Sections in correct order
- [ ] No extra sections added
- [ ] No sections removed

### 2. Package Rules Check
- [ ] UI components from @healthai/ui
- [ ] Third-party integrations from @healthai/integrations
- [ ] Database via getDiagnosticTenantContext
- [ ] No direct third-party library imports
- [ ] No custom UI component creation
- [ ] No raw database imports

### 3. Schema Compliance Check
- [ ] Uses ONLY fields from Prisma schema
- [ ] No invented fields
- [ ] Types match schema exactly

### 4. Code Quality Check
- [ ] Proper error handling
- [ ] JSDoc comments
- [ ] TypeScript strict mode
- [ ] No console.logs (use proper logging)

---

## STEP 10: TEST YOUR CHANGES

**Before marking complete:**

1. **Read the file** you just created/modified
2. **Verify** it matches the template structure
3. **Check** package rules are followed
4. **Confirm** no fields were invented
5. **Run** type checking (if applicable)

---

## COMMON MISTAKES TO AVOID

### ❌ Mistake 1: Inventing Fields
```typescript
// WRONG: Adding fields not in schema
interface LabTest {
  id: string
  name: string
  verifiedBy: string  // ← NOT in schema
}
```

### ❌ Mistake 2: Direct UI Imports
```typescript
// WRONG: Importing UI components directly
import { Button } from './components/ui/button'
import { Card } from '../ui/card'
```

### ❌ Mistake 3: Direct Third-Party Imports
```typescript
// WRONG: Importing third-party libraries directly
import twilio from 'twilio'
import Stripe from 'stripe'
```

### ❌ Mistake 4: Raw DB Queries in API Routes
```typescript
// WRONG: Database queries in API routes
export async function GET(req: Request) {
  const { db } = await getDiagnosticTenantContext(tenantId)
  const tests = await db.labTest.findMany()  // Should use service layer
}
```

### ❌ Mistake 5: Missing Tenant Isolation
```typescript
// WRONG: Not filtering by tenantId
const tests = await db.labTest.findMany()

// CORRECT: Always filter by tenantId
const tests = await db.labTest.findMany({
  where: { tenantId }
})
```

### ❌ Mistake 6: Skipping Template Sections
```typescript
// WRONG: Missing validation schemas section
export async function POST(req: Request) {
  // Directly handling request without validation
}

// CORRECT: Include all template sections
// SECTION 1: VALIDATION SCHEMAS
const CreateSchema = z.object({ ... })

// SECTION 2: TYPE DEFINITIONS
type RouteContext = { ... }

// SECTION 3: HANDLER FUNCTION
async function handler(req, context) { ... }
```

---

## ENFORCEMENT

**Your code will be REJECTED if:**
- ❌ Template structure not followed
- ❌ Package rules violated
- ❌ Fields invented (not in schema)
- ❌ Raw DB queries in API routes
- ❌ Direct UI component imports
- ❌ Direct third-party library imports
- ❌ Missing tenant isolation
- ❌ Template checklist incomplete

**Your code will be ACCEPTED if:**
- ✅ Template structure followed exactly
- ✅ Package rules followed
- ✅ Uses ONLY schema fields
- ✅ Service layer used in API routes
- ✅ Uses @healthai/ui for UI components
- ✅ Uses @healthai/integrations for third-party services
- ✅ Uses getDiagnosticTenantContext for database
- ✅ Template checklist complete

---

## FINAL CHECKLIST

Before submitting your work, verify:

- [ ] I read the appropriate template(s)
- [ ] I copied the template structure exactly
- [ ] I followed all package architecture rules
- [ ] I used ONLY fields from Prisma schema
- [ ] I completed the template checklist
- [ ] I verified compliance with all rules
- [ ] I tested my changes
- [ ] No mistakes from the common mistakes list

**If ALL checkboxes are checked, proceed with the task.**

**If ANY checkbox is unchecked, STOP and fix the issue.**

---

## TASK EXECUTION

Now execute the task: [YOUR_INSTRUCTION]

**Remember:**
1. Read templates FIRST
2. Follow package rules ALWAYS
3. Use schema types ONLY
4. Complete checklist BEFORE finishing
5. Verify compliance BEFORE submitting

**Good luck! 🚀**
```

---

## Quick Reference Card

**Save this for quick access:**

```
TEMPLATES:
- API → documentation/templates/api-template.ts
- Service → documentation/templates/service-template.ts
- Component → documentation/templates/component-template.tsx
- Integration → documentation/templates/integration-template.ts
- Database → documentation/templates/database-template.ts
- Validation → documentation/templates/validation-template.ts
- Types → documentation/templates/types-template.ts
- Test → documentation/templates/integration-test-template.ts

PACKAGE RULES:
✅ UI: import from '@healthai/ui'
✅ Third-party: import from '@healthai/integrations'
✅ Database: use getDiagnosticTenantContext(tenantId)
✅ API: use service layer (no raw DB)

FORBIDDEN:
❌ Inventing fields not in schema
❌ Direct UI component imports
❌ Direct third-party library imports
❌ Raw database imports
❌ Raw DB queries in API routes
❌ Missing tenant isolation
```

---

## Example Usage

### Example 1: Fix an API endpoint
```
Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/tests endpoint to use the service layer
```

### Example 2: Build a new feature
```
Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a patient registration form with validation
```

### Example 3: Refactor existing code
```
Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor the LabTestService to use transactions
```

### Example 4: Add integration
```
Review the prompt template at documentation/templates/AI_AGENT_PROMPT_TEMPLATE.md and add Stripe payment integration
```

---

## Benefits

**Using this prompt template ensures:**
- ✅ Consistent code structure
- ✅ Package architecture compliance
- ✅ No schema mismatches
- ✅ No invented fields
- ✅ Proper tenant isolation
- ✅ Centralized UI components
- ✅ Centralized integrations
- ✅ Safe database operations

**Result:** Clean, consistent, maintainable code that follows all platform standards.

---

**Date:** 2026-01-23  
**Status:** Ready to Use  
**Version:** 1.0
