# Master Prompt Guide

## Your New Workflow

Instead of giving raw instructions to AI agents, you now use a **master prompt template** that enforces all template and package rules automatically.

---

## The Magic Formula

```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_INSTRUCTION]
```

That's it! This single line ensures:
- ✅ Template compliance
- ✅ Package architecture rules
- ✅ No schema mismatches
- ✅ No invented fields
- ✅ Proper tenant isolation
- ✅ Consistent code structure

---

## Real Examples

### Before (Old Way - Risky)
```
Fix the /api/tests endpoint
```

**Problem:** AI might:
- ❌ Not use a template
- ❌ Add raw DB queries
- ❌ Invent fields not in schema
- ❌ Import UI components directly
- ❌ Skip validation

### After (New Way - Safe)
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/tests endpoint
```

**Result:** AI will:
- ✅ Read api-template.ts first
- ✅ Use service layer (no raw DB)
- ✅ Use only schema fields
- ✅ Follow package rules
- ✅ Complete checklist

---

## Common Tasks

### 1. Fix an API Endpoint
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/lab-tests endpoint to use the service layer
```

### 2. Build a Form Component
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and build a patient registration form with validation
```

### 3. Add Integration
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and add Stripe payment integration
```

### 4. Refactor Service
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor LabTestService to use transactions
```

### 5. Create Database Operations
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and create database operations for lab results with tenant isolation
```

---

## What the Master Prompt Does

When you use the master prompt, the AI agent will:

### Step 1: Read the Master Prompt
- Loads all template rules
- Loads all package rules
- Loads all enforcement requirements

### Step 2: Identify Task Type
- Determines which template(s) to use
- API route? Service? Component? Integration?

### Step 3: Read Appropriate Template
- Reads the full template file
- Understands required structure
- Notes all sections

### Step 4: Follow Package Rules
- UI components from @healthai/ui
- Third-party from @healthai/integrations
- Database via getDiagnosticTenantContext
- API routes use service layer

### Step 5: Use Schema Types Only
- Checks Prisma schema
- Uses ONLY defined fields
- No invented fields

### Step 6: Copy Template Structure
- All sections included
- Correct order maintained
- No deviations

### Step 7: Complete Checklist
- Verifies all requirements
- Checks package rules
- Confirms compliance

### Step 8: Execute Task
- Implements your instruction
- Follows all rules
- Produces compliant code

---

## Why This Works

### Problem: AI Agents Create Technical Debt

**Without master prompt:**
```
You: "Fix the API"

AI: Creates code with:
- Different structure than template
- Raw DB queries in API route
- Invented fields not in schema
- Direct UI component imports
- Direct third-party imports
- Missing tenant isolation

Result: Technical debt, debugging nightmare
```

**With master prompt:**
```
You: "Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the API"

AI: Creates code with:
- Exact template structure
- Service layer (no raw DB)
- Only schema fields
- @healthai/ui components
- @healthai/integrations for third-party
- Proper tenant isolation

Result: Clean, consistent, maintainable code
```

---

## Quick Reference

### The One Prompt You Need
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

### Package Rules (Enforced Automatically)
```
✅ UI: import { Button } from '@healthai/ui'
✅ Third-party: import { TwilioProvider } from '@healthai/integrations'
✅ Database: const { db } = await getDiagnosticTenantContext(tenantId)
✅ API: Use service layer (no raw DB)
```

### Templates (Selected Automatically)
```
- API route → api-template.ts
- Service → service-template.ts
- Component → component-template.tsx
- Integration → integration-template.ts
- Database → database-template.ts
- Validation → validation-template.ts
- Types → types-template.ts
- Test → integration-test-template.ts
```

---

## Advanced Usage

### Add Specific Requirements
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and fix the /api/tests endpoint to:
1. Use LabTestService
2. Add pagination support
3. Include search functionality
4. Apply rate limiting
```

### Multiple Tasks
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and:
1. Fix the /api/tests endpoint
2. Update LabTestService to support filtering
3. Add validation for test creation
```

### Refactoring
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and refactor the entire lab test module to:
1. Follow all templates
2. Use service layer
3. Add proper validation
4. Include error handling
```

---

## Shortcuts

### For Quick Tasks
See `.kiro/templates/QUICK_PROMPT.md` for:
- Copy-paste ready prompts
- Task-specific prompts
- Inline rule versions
- Ultra-short versions

### For Reference
See `.kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md` for:
- Complete master prompt
- All rules and requirements
- Common mistakes to avoid
- Verification checklists

---

## Benefits

### 1. Consistency
Every AI-generated code follows the same structure and patterns.

### 2. Safety
Package rules prevent common mistakes and security issues.

### 3. Quality
Template enforcement ensures high code quality.

### 4. Maintainability
Consistent code is easier to understand and modify.

### 5. No Technical Debt
Following templates prevents the accumulation of technical debt.

### 6. Faster Reviews
Code reviews are faster when code follows templates.

### 7. Easier Onboarding
New developers can understand code structure quickly.

---

## Success Stories

### Before Master Prompt
```
Task: "Add patient registration"

AI creates:
- Custom UI components
- Direct Twilio import
- Raw DB queries
- Invented fields
- No validation

Time to fix: 2-3 hours
Technical debt: High
```

### After Master Prompt
```
Task: "Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and add patient registration"

AI creates:
- Uses @healthai/ui
- Uses @healthai/integrations
- Service layer
- Schema fields only
- Proper validation

Time to fix: 0 hours
Technical debt: None
```

---

## Tips for Success

### Tip 1: Always Use the Master Prompt
Don't skip it, even for "quick" tasks. It takes 2 seconds to add and saves hours of debugging.

### Tip 2: Be Specific
The more specific your instruction, the better the result.

```
❌ Vague: "Fix the API"
✅ Specific: "Fix the /api/tests endpoint to use LabTestService"
```

### Tip 3: Reference Templates
When you know which template to use, mention it.

```
✅ "Fix the /api/tests endpoint following api-template.ts"
```

### Tip 4: Include Context
Provide context about what you want to achieve.

```
✅ "Build a patient registration form with validation that uses @healthai/ui components"
```

### Tip 5: Verify Results
After AI completes the task, verify:
- Template structure followed
- Package rules followed
- No invented fields
- Checklist completed

---

## Troubleshooting

### Problem: AI Didn't Follow Template
**Solution:** Make sure you included the master prompt reference:
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]
```

### Problem: AI Used Wrong Package
**Solution:** The master prompt includes package rules. If AI still violates them, explicitly mention:
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]

CRITICAL: Use @healthai/ui for UI components
```

### Problem: AI Invented Fields
**Solution:** Emphasize schema compliance:
```
Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and [YOUR_TASK]

CRITICAL: Use ONLY fields from Prisma schema
```

---

## Summary

**Your new workflow is simple:**

1. **Start every instruction with:**
   ```
   Review the prompt template at .kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md and
   ```

2. **Add your specific task:**
   ```
   fix the /api/tests endpoint
   ```

3. **Let the AI do the rest:**
   - Reads templates
   - Follows package rules
   - Uses schema types only
   - Produces compliant code

**Result:** Clean, consistent, maintainable code every time! 🚀

---

## Files Reference

- **Master Prompt:** `.kiro/templates/AI_AGENT_PROMPT_TEMPLATE.md`
- **Quick Prompts:** `.kiro/templates/QUICK_PROMPT.md`
- **This Guide:** `.kiro/templates/MASTER_PROMPT_GUIDE.md`
- **Templates:** `.kiro/templates/*.ts` and `.kiro/templates/*.tsx`

---

**Date:** 2026-01-23  
**Status:** Ready to Use  
**Your Problem:** ✅ Solved Forever
