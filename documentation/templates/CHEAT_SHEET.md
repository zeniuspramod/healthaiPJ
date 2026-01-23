# Template System Cheat Sheet

## 🚀 The One Prompt You Need

```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

---

## 📋 Quick Copy-Paste Prompts

### Fix API Endpoint
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/[endpoint] endpoint
```

### Build Component
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a [ComponentName] component
```

### Add Integration
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and add [Provider] integration
```

### Refactor Service
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor [ServiceName]
```

---

## 📁 Template Files

| What | Template | Location |
|------|----------|----------|
| API Route | api-template.ts | `.kiro/templates/api-template.ts` |
| Service | service-template.ts | `.kiro/templates/service-template.ts` |
| Component | component-template.tsx | `.kiro/templates/component-template.tsx` |
| Integration | integration-template.ts | `.kiro/templates/integration-template.ts` |
| Database | database-template.ts | `.kiro/templates/database-template.ts` |
| Validation | validation-template.ts | `.kiro/templates/validation-template.ts` |
| Types | types-template.ts | `.kiro/templates/types-template.ts` |
| Test | integration-test-template.ts | `.kiro/templates/integration-test-template.ts` |

---

## ✅ Package Rules (MANDATORY)

### UI Components
```typescript
✅ import { Button, Card, Input } from '@healthai/ui'
❌ import { Button } from './ui/button'
❌ import { Button } from './components/ui/button'
❌ const CustomButton = () => <button>...</button>
```

### Third-Party Integrations
```typescript
✅ import { TwilioProvider } from '@healthai/integrations'
✅ import { StripeProvider } from '@healthai/integrations'
❌ import twilio from 'twilio'
❌ import Stripe from 'stripe'
```

### Database Operations
```typescript
✅ const { db } = await getDiagnosticTenantContext(tenantId)
✅ await db.labTest.findMany({ where: { tenantId } })
❌ import { db } from '@healthai/database'
❌ await db.labTest.findMany()  // Missing tenantId
```

### API Routes
```typescript
✅ const tests = await LabTestService.findMany(tenantId, filters)
❌ const { db } = await getDiagnosticTenantContext(tenantId)
❌ const tests = await db.labTest.findMany()  // Raw DB in API
```

---

## 🚫 Common Mistakes

### ❌ Mistake 1: Inventing Fields
```typescript
// WRONG: Field not in Prisma schema
interface LabTest {
  verifiedBy: string  // ← NOT in schema
}
```

### ❌ Mistake 2: Direct UI Imports
```typescript
// WRONG
import { Button } from './ui/button'
```

### ❌ Mistake 3: Direct Third-Party Imports
```typescript
// WRONG
import twilio from 'twilio'
```

### ❌ Mistake 4: Raw DB in API
```typescript
// WRONG
export async function GET(req: Request) {
  const { db } = await getDiagnosticTenantContext(tenantId)
  const tests = await db.labTest.findMany()
}
```

### ❌ Mistake 5: Missing Tenant Isolation
```typescript
// WRONG
await db.labTest.findMany()

// CORRECT
await db.labTest.findMany({ where: { tenantId } })
```

---

## ✅ Correct Patterns

### API Route Pattern
```typescript
// 1. Import service
import { LabTestService } from '@healthai/services'

// 2. Use service in handler
export async function GET(req: Request) {
  const tests = await LabTestService.findMany(tenantId, filters)
  return Response.json(tests)
}
```

### Component Pattern
```typescript
// 1. Import from @healthai/ui
import { Button, Card, Input } from '@healthai/ui'

// 2. Use in component
export function MyComponent() {
  return (
    <Card>
      <Input />
      <Button>Submit</Button>
    </Card>
  )
}
```

### Integration Pattern
```typescript
// 1. Create in @healthai/integrations
// packages/integrations/src/adapters/messaging/twilio.ts

export class TwilioProvider {
  async testConnection() { ... }
  async healthCheck() { ... }
  async sendSMS() { ... }
}

// 2. Import in app
import { TwilioProvider } from '@healthai/integrations'
```

### Database Pattern
```typescript
// 1. Get tenant context
const { db } = await getDiagnosticTenantContext(tenantId)

// 2. Always filter by tenantId
const tests = await db.labTest.findMany({
  where: { tenantId }
})
```

---

## 📝 Verification Checklist

Before submitting code, verify:

- [ ] Used master prompt template
- [ ] Read appropriate template file
- [ ] Followed template structure exactly
- [ ] Used @healthai/ui for UI components
- [ ] Used @healthai/integrations for third-party
- [ ] Used getDiagnosticTenantContext for database
- [ ] Used ONLY fields from Prisma schema
- [ ] No invented fields
- [ ] No raw DB queries in API routes
- [ ] Completed template checklist

---

## 🎯 Quick Decision Tree

```
Need to write code?
  ↓
Use master prompt
  ↓
What are you building?
  ↓
├─ API route? → Read api-template.ts
├─ Service? → Read service-template.ts
├─ Component? → Read component-template.tsx
├─ Integration? → Read integration-template.ts
├─ Database ops? → Read database-template.ts
├─ Validation? → Read validation-template.ts
├─ Types? → Read types-template.ts
└─ Test? → Read integration-test-template.ts
  ↓
Follow template structure
  ↓
Apply package rules
  ↓
Use schema types only
  ↓
Complete checklist
  ↓
✅ Done!
```

---

## 📚 Documentation Files

| File | Purpose |
|------|---------|
| `AI_AGENT_PROMPT_TEMPLATE.md` | Master prompt with all rules |
| `QUICK_PROMPT.md` | Copy-paste ready prompts |
| `MASTER_PROMPT_GUIDE.md` | Complete usage guide |
| `CHEAT_SHEET.md` | This file - quick reference |
| `README.md` | Template system overview |
| `TEMPLATE_ENFORCEMENT_GUIDE.md` | Enforcement strategies |
| `TEMPLATE_SYSTEM_OVERVIEW.md` | System architecture |
| `COMPLETION_SUMMARY.md` | What was completed |

---

## 🔥 Pro Tips

### Tip 1: Always Start with Master Prompt
```
✅ Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [task]
❌ Just [task]
```

### Tip 2: Be Specific
```
✅ Fix the /api/lab-tests endpoint to use LabTestService
❌ Fix the API
```

### Tip 3: Mention Template
```
✅ Build PatientForm following component-template.tsx
❌ Build PatientForm
```

### Tip 4: Include Package Rules
```
✅ Add Stripe integration in @healthai/integrations package
❌ Add Stripe integration
```

### Tip 5: Verify Results
After AI completes, check:
- Template structure ✓
- Package rules ✓
- Schema fields only ✓
- Checklist complete ✓

---

## 🎨 Visual Summary

```
┌─────────────────────────────────────────────────────────┐
│  Master Prompt Template                                 │
│  ↓                                                       │
│  Enforces:                                              │
│  • Template structure                                   │
│  • Package rules                                        │
│  • Schema compliance                                    │
│  • No invented fields                                   │
│  ↓                                                       │
│  Results in:                                            │
│  ✅ Consistent code                                     │
│  ✅ No technical debt                                   │
│  ✅ Easy maintenance                                    │
│  ✅ Fast reviews                                        │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Get Started

1. **Copy this prompt:**
   ```
   Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and
   ```

2. **Add your task:**
   ```
   fix the /api/tests endpoint
   ```

3. **Send to AI agent**

4. **Verify results**

5. **Done! 🎉**

---

## 📞 Need Help?

- **Full Guide:** `.kiro/templates/MASTER_PROMPT_GUIDE.md`
- **Quick Prompts:** `.kiro/templates/QUICK_PROMPT.md`
- **Master Prompt:** `.kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md`
- **Templates:** `.kiro/templates/*.ts` and `.kiro/templates/*.tsx`

---

**Print this and keep it handy! 📌**

**Date:** 2026-01-23  
**Version:** 1.0  
**Status:** Ready to Use
