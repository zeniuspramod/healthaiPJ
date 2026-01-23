# Quick Prompt Template

## Copy-Paste Ready Prompts

Use these prompts for common tasks. Just replace `[YOUR_TASK]` with your specific instruction.

---

## Standard Prompt (Recommended)

```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

**Examples:**
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/tests endpoint

Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a patient registration form

Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor LabTestService to use transactions

Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and add Stripe payment integration
```

---

## Inline Prompt (For Quick Tasks)

If you want to include the rules inline without referencing the template file:

```
CRITICAL RULES:
1. Read template from .kiro/templates/ FIRST
2. UI components: MUST use @healthai/ui
3. Third-party: MUST use @healthai/integrations  
4. Database: MUST use getDiagnosticTenantContext
5. API routes: MUST use service layer (no raw DB)
6. Use ONLY fields from Prisma schema (no invented fields)
7. Complete template checklist before finishing

TASK: [YOUR_TASK]
```

**Examples:**
```
CRITICAL RULES:
1. Read template from .kiro/templates/ FIRST
2. UI components: MUST use @healthai/ui
3. Third-party: MUST use @healthai/integrations  
4. Database: MUST use getDiagnosticTenantContext
5. API routes: MUST use service layer (no raw DB)
6. Use ONLY fields from Prisma schema (no invented fields)
7. Complete template checklist before finishing

TASK: Fix the /api/tests endpoint to follow template structure
```

---

## Ultra-Short Prompt (For Experienced Use)

```
Follow .kiro/templates/ rules and [YOUR_TASK]
```

**Examples:**
```
Follow .kiro/templates/ rules and fix /api/tests

Follow .kiro/templates/ rules and build patient form

Follow .kiro/templates/ rules and add Stripe integration
```

---

## Task-Specific Prompts

### For API Routes
```
Review .kiro/templates/api-template.ts and [YOUR_API_TASK]

Rules:
- Use service layer (no raw DB)
- Include validation schemas
- Apply rate limiting
- Complete all 4 sections
```

### For React Components
```
Review .kiro/templates/component-template.tsx and [YOUR_COMPONENT_TASK]

Rules:
- Use @healthai/ui components ONLY
- No custom UI components
- Include error handling
- Include loading states
```

### For Third-Party Integrations
```
Review .kiro/templates/integration-template.ts and [YOUR_INTEGRATION_TASK]

Rules:
- Create in @healthai/integrations package
- Implement testConnection()
- Implement healthCheck()
- Include webhook verification
```

### For Database Operations
```
Review .kiro/templates/database-template.ts and [YOUR_DATABASE_TASK]

Rules:
- Use getDiagnosticTenantContext
- Always filter by tenantId
- Use transactions for multi-step ops
- Use schema types ONLY
```

### For Service Classes
```
Review .kiro/templates/service-template.ts and [YOUR_SERVICE_TASK]

Rules:
- Implement CRUD methods
- Use schema types ONLY
- Use transactions for multi-step ops
- Keep business logic here
```

---

## Common Task Examples

### Fix an API Endpoint
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/lab-tests endpoint to:
1. Use LabTestService instead of raw DB queries
2. Add proper validation schemas
3. Apply rate limiting
4. Follow api-template.ts structure
```

### Build a Form Component
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a PatientRegistrationForm component that:
1. Uses @healthai/ui components
2. Includes form validation
3. Has loading and error states
4. Follows component-template.tsx structure
```

### Add Payment Integration
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and add Razorpay payment integration:
1. Create in @healthai/integrations package
2. Implement testConnection() and healthCheck()
3. Add payment intent creation
4. Include webhook verification
5. Follow integration-template.ts structure
```

### Refactor Service Class
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor LabResultService to:
1. Use getDiagnosticTenantContext
2. Add transaction support for multi-step operations
3. Use ONLY fields from Prisma schema
4. Follow service-template.ts structure
```

---

## Package Rules Quick Reference

**Always include these rules in your prompts:**

```
PACKAGE RULES:
✅ UI: import { Button } from '@healthai/ui'
✅ Third-party: import { TwilioProvider } from '@healthai/integrations'
✅ Database: const { db } = await getDiagnosticTenantContext(tenantId)
✅ API: Use service layer (no raw DB queries)

❌ FORBIDDEN:
- import { Button } from './ui/button'
- import twilio from 'twilio'
- import { db } from '@healthai/database'
- Raw DB queries in API routes
- Inventing fields not in schema
```

---

## Template Selection Guide

**Include this when the AI needs to choose a template:**

```
TEMPLATE SELECTION:
- API route? → .kiro/templates/api-template.ts
- Service class? → .kiro/templates/service-template.ts
- React component? → .kiro/templates/component-template.tsx
- Third-party integration? → .kiro/templates/integration-template.ts
- Database operations? → .kiro/templates/database-template.ts
- Validation schema? → .kiro/templates/validation-template.ts
- TypeScript types? → .kiro/templates/types-template.ts
- Integration test? → .kiro/templates/integration-test-template.ts
```

---

## Verification Checklist

**Add this to ensure compliance:**

```
BEFORE FINISHING:
- [ ] Read appropriate template
- [ ] Followed template structure exactly
- [ ] Used @healthai/ui for UI components
- [ ] Used @healthai/integrations for third-party services
- [ ] Used getDiagnosticTenantContext for database
- [ ] Used ONLY fields from Prisma schema
- [ ] Completed template checklist
- [ ] No invented fields
- [ ] No raw DB queries in API routes
```

---

## Pro Tips

### Tip 1: Be Specific
```
❌ Vague: "Fix the API"
✅ Specific: "Fix the /api/lab-tests endpoint to use LabTestService and follow api-template.ts"
```

### Tip 2: Include Context
```
❌ No context: "Build a form"
✅ With context: "Build a PatientRegistrationForm using @healthai/ui components with validation"
```

### Tip 3: Reference Templates
```
❌ No reference: "Create a service"
✅ With reference: "Create LabTestService following service-template.ts structure"
```

### Tip 4: Specify Package Rules
```
❌ No rules: "Add Twilio integration"
✅ With rules: "Add Twilio integration in @healthai/integrations package with testConnection()"
```

---

## Summary

**Your go-to prompt:**
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

**This ensures:**
- ✅ Template compliance
- ✅ Package architecture rules
- ✅ No schema mismatches
- ✅ Consistent code structure
- ✅ Proper tenant isolation

**Use it for EVERY task to maintain code quality! 🚀**
