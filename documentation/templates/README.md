# Code Templates - MANDATORY for All AI Agents

## Purpose

These templates are **MANDATORY** for all code generation and refactoring. AI agents MUST use these templates and MUST NOT deviate from them.

## Why Templates?

**Problem:** AI agents invent their own patterns, creating inconsistency
**Solution:** Enforce standard templates that AI must follow

## Template Categories

1. **API Template** - All API route handlers
2. **Service Template** - All service layer classes
3. **Component Template** - All React components
4. **Integration Template** - All third-party integrations
5. **Integration Test Template** - All integration tests
6. **Database Template** - All database operations
7. **Validation Template** - All Zod schemas
8. **Types Template** - All TypeScript interfaces

## Documentation Files

1. **AI_AGENT_PROMPT_TEMPLATE.md** - Master prompt template (USE THIS!)
2. **QUICK_PROMPT.md** - Copy-paste ready prompts
3. **MASTER_PROMPT_GUIDE.md** - Complete usage guide
4. **CHEAT_SHEET.md** - Quick reference card
5. **README.md** - This file
6. **TEMPLATE_ENFORCEMENT_GUIDE.md** - Enforcement strategies
7. **TEMPLATE_SYSTEM_OVERVIEW.md** - System architecture
8. **COMPLETION_SUMMARY.md** - What was completed

## How to Use

### For AI Agents:

**Use the Master Prompt Template for ALL tasks:**

```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

**Examples:**
- `Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/tests endpoint`
- `Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a patient registration form`

**See `.kiro/templates/QUICK_PROMPT.md` for more examples and shortcuts.**

**Core Rules:**
```
RULE: Before writing ANY code, read the appropriate template
RULE: Copy the template structure exactly
RULE: Fill in the template with specific logic
RULE: Do NOT deviate from template structure
RULE: Do NOT add sections not in template
RULE: Do NOT remove sections from template
```

### For Humans:
1. Use the master prompt template for all AI instructions
2. Review templates before starting work
3. Use templates as checklist
4. Verify AI agent followed template
5. Reject code that doesn't match template

## Enforcement

### Automated Checks:
- ESLint rules enforce template structure
- TypeScript types enforce template contracts
- Tests verify template compliance

### Manual Checks:
- Code review checklist includes template verification
- CI/CD pipeline checks template compliance

## Template Updates

**Only update templates through:**
1. Team discussion
2. Architecture review
3. Documented decision (ADR)
4. Update all existing code to match

**Never update templates ad-hoc or per-file.**

---

## Quick Reference

### Master Prompt Template
See: `.kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md`

**Usage:**
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

### Quick Prompts
See: `.kiro/templates/QUICK_PROMPT.md` for copy-paste ready prompts

### Template Files

| Template | Use For | Location |
|----------|---------|----------|
| API | All API routes | `templates/api-template.ts` |
| Service | All service classes | `templates/service-template.ts` |
| Component | All React components | `templates/component-template.tsx` |
| Integration | All third-party integrations | `templates/integration-template.ts` |
| Integration Test | All integration tests | `templates/integration-test-template.ts` |
| Database | All DB operations | `templates/database-template.ts` |
| Validation | All Zod schemas | `templates/validation-template.ts` |
| Types | All TypeScript types | `templates/types-template.ts` |

### Package Rules

| Rule | Correct | Wrong |
|------|---------|-------|
| UI Components | `import { Button } from '@healthai/ui'` | `import { Button } from './ui/button'` |
| Third-Party | `import { TwilioProvider } from '@healthai/integrations'` | `import twilio from 'twilio'` |
| Database | `const { db } = await getDiagnosticTenantContext(tenantId)` | `import { db } from '@healthai/database'` |
| API Routes | Use service layer | Raw DB queries |

---

**REMEMBER: Templates are not suggestions - they are requirements.**
