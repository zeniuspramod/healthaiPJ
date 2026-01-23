# Template Enforcement Guide

## Purpose

This guide explains how to **force** AI agents to use templates and prevent them from deviating.

---

## 🎯 The Strategy: Multi-Layer Enforcement

We use **5 layers of enforcement** to ensure AI agents follow templates:

```
Layer 1: Explicit Instructions (AI Prompt)
Layer 2: File Structure (Template Files)
Layer 3: Automated Checks (Linting/TypeScript)
Layer 4: Human Review (Code Review Checklist)
Layer 5: CI/CD Gates (Automated Pipeline)
```

---

## Layer 1: Explicit Instructions in AI Prompt

### AI Agent Prompt Template

**Use this EXACT prompt for every refactoring task:**

```
CRITICAL INSTRUCTIONS - READ FIRST:

Before writing ANY code, you MUST:
1. Read the appropriate template from .kiro/templates/
2. Copy the template structure EXACTLY
3. Fill in the [PLACEHOLDERS] with specific values
4. Do NOT deviate from template structure
5. Do NOT add sections not in template
6. Do NOT remove sections from template
7. Do NOT change the order of sections

TEMPLATES LOCATION: .kiro/templates/

TEMPLATE SELECTION:
- API routes → api-template.ts
- Service classes → service-template.ts
- React components → component-template.tsx
- Third-party integrations → integration-template.ts
- Integration tests → integration-test-template.ts
- Database operations → database-template.ts
- Validation schemas → validation-template.ts
- TypeScript types → types-template.ts

PACKAGE RULES (CRITICAL):
- UI components MUST use @healthai/ui package
  ✅ import { Button, Card } from '@healthai/ui'
  ❌ import { Button } from './components/ui/button'
  
- Third-party integrations MUST use @healthai/integrations package
  ✅ import { TwilioProvider } from '@healthai/integrations'
  ❌ import twilio from 'twilio'
  
- Database operations MUST use getDiagnosticTenantContext
  ✅ const { db } = await getDiagnosticTenantContext(tenantId)
  ❌ import { db } from '@healthai/database'

MANDATORY STEPS:
1. Read template file
2. Copy template to new file
3. Replace [PLACEHOLDERS] with actual values
4. Verify structure matches template
5. Run template checklist at end of file

VERIFICATION:
- [ ] Template structure preserved
- [ ] All sections present
- [ ] Checklist completed
- [ ] No extra sections added
- [ ] No sections removed

If you deviate from template, the code will be REJECTED.
```

---

## Layer 2: File Structure Enforcement

### Template File Organization

```
.kiro/templates/
├── README.md                           # Template overview
├── TEMPLATE_ENFORCEMENT_GUIDE.md       # This file
├── api-template.ts                     # API route template
├── service-template.ts                 # Service class template
├── validation-template.ts              # Zod schema template
├── types-template.ts                   # TypeScript types template
├── integration-test-template.ts        # Integration test template
├── component-template.tsx              # React component template
├── database-template.ts                # Database operation template
└── examples/                           # Working examples
    ├── api-example.ts
    ├── service-example.ts
    └── ...
```

### How to Reference Templates

**In AI Prompt:**
```
STEP 1: Read template
File: .kiro/templates/api-template.ts
Command: Read the entire file

STEP 2: Copy template structure
Copy sections 1-4 exactly as shown

STEP 3: Fill in placeholders
Replace [ServiceName] with actual service name
Replace [HTTP_METHOD] with GET/POST/PUT/DELETE
Replace [ROUTE_PATH] with actual route path
```

---

## Layer 3: Automated Checks

### 3.1 ESLint Rules

Create custom ESLint rules to enforce template structure and package usage:

**File:** `.eslintrc.js`

```javascript
module.exports = {
  rules: {
    // Enforce API route structure
    'custom/api-route-structure': 'error',
    
    // Enforce service class structure
    'custom/service-class-structure': 'error',
    
    // Enforce no raw DB queries in API routes
    'custom/no-raw-db-in-api': 'error',
    
    // Enforce validation schemas
    'custom/require-validation': 'error',
    
    // PACKAGE ENFORCEMENT RULES
    
    // Enforce @healthai/ui for UI components
    'custom/use-shared-ui-components': 'error',
    
    // Enforce @healthai/integrations for third-party services
    'custom/use-shared-integrations': 'error',
    
    // Enforce getDiagnosticTenantContext for database
    'custom/use-tenant-context': 'error',
  }
}
```

**Custom Rule Example: No Raw DB in API**

```javascript
// .eslint/rules/no-raw-db-in-api.js
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Disallow raw database queries in API routes',
      category: 'Best Practices',
    },
  },
  create(context) {
    return {
      CallExpression(node) {
        // Check if in API route file
        const filename = context.getFilename()
        if (!filename.includes('/app/api/')) return
        
        // Check for getDiagnosticTenantContext
        if (
          node.callee.name === 'getDiagnosticTenantContext' ||
          (node.callee.property && node.callee.property.name === 'findMany') ||
          (node.callee.property && node.callee.property.name === 'create')
        ) {
          context.report({
            node,
            message: 'Raw database queries not allowed in API routes. Use service layer instead.',
          })
        }
      },
    }
  },
}
```

**Custom Rule Example: Use Shared UI Components**

```javascript
// .eslint/rules/use-shared-ui-components.js
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce using @healthai/ui for UI components',
      category: 'Best Practices',
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value
        
        // Check for local UI component imports
        if (
          source.includes('./components/ui/') ||
          source.includes('../components/ui/') ||
          source.includes('./ui/') ||
          source.includes('../ui/')
        ) {
          context.report({
            node,
            message: 'Use @healthai/ui package instead of local UI components. Import from "@healthai/ui".',
          })
        }
        
        // Check for direct shadcn imports
        if (source.startsWith('@radix-ui/')) {
          context.report({
            node,
            message: 'Use @healthai/ui package instead of direct Radix UI imports.',
          })
        }
      },
    }
  },
}
```

**Custom Rule Example: Use Shared Integrations**

```javascript
// .eslint/rules/use-shared-integrations.js
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce using @healthai/integrations for third-party services',
      category: 'Best Practices',
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value
        const filename = context.getFilename()
        
        // Skip if in integrations package itself
        if (filename.includes('packages/integrations/')) return
        
        // List of third-party services that should use @healthai/integrations
        const thirdPartyServices = [
          'twilio',
          'stripe',
          '@stripe/stripe-js',
          'sendgrid',
          '@sendgrid/mail',
          'resend',
          'aws-sdk',
          '@aws-sdk',
          'openai',
          'anthropic',
          '@anthropic-ai/sdk',
          'google-auth-library',
          'razorpay',
          'paypal',
        ]
        
        // Check if importing third-party service directly
        if (thirdPartyServices.some(service => source.startsWith(service))) {
          context.report({
            node,
            message: `Use @healthai/integrations package instead of direct "${source}" import.`,
          })
        }
      },
    }
  },
}
```

**Custom Rule Example: Use Tenant Context**

```javascript
// .eslint/rules/use-tenant-context.js
module.exports = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Enforce using getDiagnosticTenantContext for database operations',
      category: 'Best Practices',
    },
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        const source = node.source.value
        const filename = context.getFilename()
        
        // Skip if in database package itself
        if (filename.includes('packages/database/')) return
        
        // Check for direct db import
        if (source === '@healthai/database') {
          const importedNames = node.specifiers.map(spec => spec.imported?.name)
          
          if (importedNames.includes('db')) {
            context.report({
              node,
              message: 'Use getDiagnosticTenantContext() instead of direct db import for tenant isolation.',
            })
          }
        }
      },
    }
  },
}
```

### 3.2 TypeScript Strict Mode

**File:** `tsconfig.json`

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "strictPropertyInitialization": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

This prevents:
- Using fields not in types
- Type mismatches
- Undefined values

### 3.3 Template Validation Script

**File:** `scripts/validate-templates.ts`

```typescript
import fs from 'fs'
import path from 'path'

interface TemplateSection {
  name: string
  required: boolean
  pattern: RegExp
}

const API_TEMPLATE_SECTIONS: TemplateSection[] = [
  { name: 'Validation Schemas', required: true, pattern: /SECTION 1: VALIDATION SCHEMAS/ },
  { name: 'Type Definitions', required: true, pattern: /SECTION 2: TYPE DEFINITIONS/ },
  { name: 'Handler Function', required: true, pattern: /SECTION 3: HANDLER FUNCTION/ },
  { name: 'Export with Rate Limiting', required: true, pattern: /SECTION 4: EXPORT WITH RATE LIMITING/ },
]

function validateApiRoute(filePath: string): { valid: boolean; errors: string[] } {
  const content = fs.readFileSync(filePath, 'utf-8')
  const errors: string[] = []
  
  // Check for required sections
  for (const section of API_TEMPLATE_SECTIONS) {
    if (section.required && !section.pattern.test(content)) {
      errors.push(`Missing required section: ${section.name}`)
    }
  }
  
  // Check for raw DB queries
  if (content.includes('getDiagnosticTenantContext') && content.includes('db.')) {
    errors.push('Raw database queries found - use service layer')
  }
  
  // Check for rate limiting
  if (!content.includes('withRateLimit')) {
    errors.push('Missing rate limiting')
  }
  
  return {
    valid: errors.length === 0,
    errors
  }
}

// Run validation
const apiFiles = glob.sync('apps/*/app/api/**/*.ts')
let hasErrors = false

for (const file of apiFiles) {
  const result = validateApiRoute(file)
  if (!result.valid) {
    console.error(`❌ ${file}`)
    result.errors.forEach(err => console.error(`   - ${err}`))
    hasErrors = true
  }
}

if (hasErrors) {
  process.exit(1)
}

console.log('✅ All API routes follow template structure')
```

**Run in CI/CD:**
```bash
npm run validate:templates
```

---

## Layer 4: Human Review Checklist

### Code Review Template

**Use this checklist for EVERY pull request:**

```markdown
## Template Compliance Review

### API Routes
- [ ] Uses api-template.ts structure
- [ ] All 4 sections present
- [ ] No raw database queries
- [ ] Rate limiting applied
- [ ] Validation schemas defined
- [ ] Service layer used
- [ ] Error handling complete
- [ ] JSDoc comments present

### Service Classes
- [ ] Uses service-template.ts structure
- [ ] All sections present
- [ ] Uses schema types only
- [ ] No invented fields
- [ ] Transactions for multi-step ops
- [ ] CRUD methods implemented
- [ ] Business logic methods documented
- [ ] Helper methods private

### React Components
- [ ] Uses component-template.tsx structure
- [ ] All sections present
- [ ] Uses @healthai/ui components
- [ ] No custom UI components
- [ ] Proper state management
- [ ] Error handling
- [ ] Loading states
- [ ] Accessibility (labels, aria-*)

### Third-Party Integrations
- [ ] Uses integration-template.ts structure
- [ ] In @healthai/integrations package
- [ ] testConnection() implemented
- [ ] healthCheck() implemented
- [ ] Proper error handling
- [ ] No direct imports in apps
- [ ] Webhook verification (if applicable)

### Database Operations
- [ ] Uses database-template.ts structure
- [ ] Uses getDiagnosticTenantContext
- [ ] Always filters by tenantId
- [ ] Transactions for multi-step ops
- [ ] Uses schema types only
- [ ] No raw SQL queries

### Validation Schemas
- [ ] Uses validation-template.ts structure
- [ ] All sections present
- [ ] Matches Prisma schema
- [ ] Clear error messages
- [ ] TypeScript types inferred
- [ ] No invented fields

### Types
- [ ] Uses types-template.ts structure
- [ ] Generated from Prisma schema
- [ ] No invented fields
- [ ] Proper TypeScript syntax
- [ ] Exported correctly

### Package Usage (CRITICAL)
- [ ] UI components from @healthai/ui
- [ ] Third-party integrations from @healthai/integrations
- [ ] Database via getDiagnosticTenantContext
- [ ] No direct third-party library imports
- [ ] No custom UI component creation
- [ ] No raw database imports

### Overall
- [ ] No template deviations
- [ ] Consistent with existing code
- [ ] Follows Platform Standards
- [ ] Tests included
- [ ] Documentation updated

**If ANY checkbox is unchecked, request changes.**
```

---

## Layer 5: CI/CD Pipeline Gates

### GitHub Actions Workflow

**File:** `.github/workflows/template-validation.yml`

```yaml
name: Template Validation

on:
  pull_request:
    paths:
      - 'apps/*/app/api/**/*.ts'
      - 'packages/services/**/*.ts'

jobs:
  validate-templates:
    runs-on: ubuntu-latest
    
    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run ESLint
        run: npm run lint
      
      - name: Run TypeScript compiler
        run: npm run type-check
      
      - name: Validate template compliance
        run: npm run validate:templates
      
      - name: Check for raw DB queries in API routes
        run: |
          if grep -r "getDiagnosticTenantContext" apps/*/app/api/ | grep -v "// Template"; then
            echo "❌ Raw database queries found in API routes"
            exit 1
          fi
      
      - name: Check for missing rate limiting
        run: |
          if ! grep -r "withRateLimit" apps/*/app/api/; then
            echo "❌ Missing rate limiting in API routes"
            exit 1
          fi
      
      - name: Check for direct UI component imports
        run: |
          if grep -r "from ['\"]\..*\/ui\/" apps/*/components/ apps/*/app/; then
            echo "❌ Direct UI component imports found - use @healthai/ui"
            exit 1
          fi
      
      - name: Check for direct third-party integration imports
        run: |
          if grep -r "from ['\"]twilio\|stripe\|sendgrid\|openai\|anthropic" apps/*/; then
            echo "❌ Direct third-party imports found - use @healthai/integrations"
            exit 1
          fi
      
      - name: Check for direct database imports
        run: |
          if grep -r "import.*{ db }.*from.*@healthai/database" apps/*/; then
            echo "❌ Direct db imports found - use getDiagnosticTenantContext"
            exit 1
          fi
      
      - name: Comment on PR
        if: failure()
        uses: actions/github-script@v6
        with:
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: '❌ Template validation failed. Please ensure your code follows the templates in `.kiro/templates/`'
            })
```

---

## 🚨 Enforcement in Practice

### For AI Agents

**Step 1: Before Starting**
```
AI Agent: I need to create a new API route
Action: Read .kiro/templates/api-template.ts
Result: Template structure loaded
```

**Step 2: During Development**
```
AI Agent: Writing API route code
Action: Copy template sections 1-4
Action: Fill in [PLACEHOLDERS]
Result: Code follows template structure
```

**Step 3: Before Committing**
```
AI Agent: Code complete
Action: Run template checklist
Action: Verify all sections present
Result: Template compliance confirmed
```

### For Humans

**Step 1: Code Review**
```
Reviewer: Reviewing pull request
Action: Use code review checklist
Action: Verify template compliance
Result: Approve or request changes
```

**Step 2: CI/CD**
```
Pipeline: Running automated checks
Action: ESLint, TypeScript, template validation
Result: Pass or fail
```

---

## 📋 Quick Reference: Template Selection

| Task | Template | Key Sections |
|------|----------|--------------|
| Create API route | `api-template.ts` | Validation, Handler, Rate Limiting |
| Create service | `service-template.ts` | CRUD, Business Logic, Helpers |
| Create component | `component-template.tsx` | Props, State, Render, @healthai/ui |
| Create integration | `integration-template.ts` | Config, testConnection, healthCheck |
| Create test | `integration-test-template.ts` | Setup, Tests, Teardown |
| Create DB operations | `database-template.ts` | Tenant Context, CRUD, Transactions |
| Create validation | `validation-template.ts` | Create, Update, Filters |
| Create types | `types-template.ts` | Schema Types, Service Types |

---

## 🎯 Success Criteria

**Template enforcement is successful when:**

✅ All new code follows templates  
✅ AI agents reference templates first  
✅ ESLint catches deviations  
✅ TypeScript enforces types  
✅ CI/CD blocks non-compliant code  
✅ Code reviews verify compliance  
✅ No schema mismatches  
✅ Consistent patterns across codebase  

---

## 🔧 Troubleshooting

### Problem: AI agent ignores template

**Solution:**
1. Make template reference explicit in prompt
2. Add "Read template first" as step 1
3. Include template checklist in prompt
4. Verify AI agent can access template files

### Problem: Template validation fails in CI/CD

**Solution:**
1. Run validation locally first
2. Check ESLint output
3. Check TypeScript errors
4. Review template checklist
5. Fix issues before pushing

### Problem: Code review finds template violations

**Solution:**
1. Compare code to template side-by-side
2. Identify missing sections
3. Add missing sections
4. Re-run validation
5. Request re-review

---

## 📚 Additional Resources

- **Platform Standards:** `documentation/Platform_Standards.md`
- **ADR-001:** `documentation/technical-debt/ADR-001-service-layer-pattern.md`
- **Safety Protocol:** `.kiro/specs/diagnostic-center-api-service-layer-audit/AI_AGENT_SAFETY_PROTOCOL.md`
- **Pilot Guide:** `.kiro/specs/diagnostic-center-api-service-layer-audit/PILOT_REFACTORING_GUIDE.md`

---

**Remember: Templates are not suggestions - they are requirements.**

**Enforcement is not optional - it's mandatory.**

**Consistency is not a goal - it's a guarantee.**
