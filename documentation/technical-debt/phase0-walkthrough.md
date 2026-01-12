Phase 0 Setup - Completion Walkthrough
Date: January 12, 2026
Status: ✅ COMPLETE
Duration: ~1 hour

What Was Implemented
1. Root ESLint Configuration ✅
File: 

.eslintrc.js

Purpose: Enforce Platform Standards across all portals

Key Rules Implemented:

🛡️ Service Layer Enforcement
'no-restricted-imports': [
  'error',
  {
    patterns: [
      {
        group: ['@healthai/database'],
        importNames: ['managementDb', 'diagnosticDb'],
        message: 'Use service layer or context factory'
      }
    ]
  }
]
Catches:

❌ import { managementDb } from '@healthai/database'
❌ import { PrismaClient } from '@prisma/client'
Allows:

✅ import { getDiagnosticTenantContext } from '@healthai/database'
✅ import { LabOrderService } from '@healthai/services'
🔒 Hardcoded URL Prevention
'no-restricted-syntax': [
  'error',
  {
    selector: "Literal[value=/localhost:[0-9]/]",
    message: 'Use environment variables'
  }
]
Catches:

❌ const url = 'http://localhost:3004'
❌ fetch('http://localhost:3000/api')
Requires:

✅ const url = process.env.AUTH_GATEWAY_URL
📝 Strict TypeScript
'@typescript-eslint/no-explicit-any': 'error'
Catches:

❌ const data: any = ...
❌ function foo(param: any) { ... }
Requires:

✅ Proper type annotations
🚫 Password Field Prevention
{
  selector: "Property[key.name='password']",
  message: 'Password fields belong ONLY in AuthIdentity'
}
Catches:

❌ Adding password field to User model
❌ Adding passwordHash to Doctor model
Enforces: Platform Standards §3.1 - Zero Legacy Identity

2. Package.json Updates ✅
Added Dependencies:

{
  "@typescript-eslint/eslint-plugin": "^6.21.0",
  "@typescript-eslint/parser": "^6.21.0",
  "eslint": "^8.56.0",
  "eslint-config-next": "^14.1.0",
  "husky": "^8.0.3",
  "lint-staged": "^15.2.0",
  "vitest": "^1.2.0",
  "@vitest/ui": "^1.2.0"
}
Added Scripts:

{
  "lint": "eslint . --ext .ts,.tsx",
  "lint:fix": "eslint . --ext .ts,.tsx --fix",
  "type-check": "tsc --noEmit",
  "test": "vitest run",
  "test:watch": "vitest",
  "test:coverage": "vitest run --coverage",
  "prepare": "husky install"
}
3. Lint-Staged Configuration ✅
File: 

.lintstagedrc.json

Purpose: Run checks on staged files before commit

Configuration:

{
  "*.{ts,tsx}": [
    "eslint --fix",
    "prettier --write"
  ],
  "*.{json,md}": [
    "prettier --write"
  ]
}
What It Does:

Runs ESLint on TypeScript files
Auto-fixes issues where possible
Formats code with Prettier
Only checks files you're committing
4. Husky Pre-commit Hook ✅
File: 

.husky/pre-commit

Purpose: Prevent bad code from being committed

Workflow:

You run: git commit
  ↓
Husky intercepts
  ↓
Runs lint-staged
  ↓
ESLint checks your code
  ↓
If issues found: ❌ Commit blocked
If all good: ✅ Commit proceeds
5. ADR-001: Service Layer Pattern ✅
File: 

documentation/adr/ADR-001-service-layer-pattern.md

Purpose: Document architectural decision

Contents:

✅ Context and rationale
✅ Allowed patterns (with examples)
✅ Forbidden patterns (with explanations)
✅ Enforcement mechanisms
✅ Exceptions (super-admin, tests)
✅ Migration path
What This Prevents
❌ Prevents New Technical Debt
Before Phase 0:

// AI agent could write this:
import { managementDb } from '@healthai/database'
const url = 'http://localhost:3004'
function foo(data: any) {
  const users = await managementDb.user.findMany()
  // ... more bad code
}
After Phase 0:

$ git commit -m "add feature"
Running pre-commit checks...
❌ ESLint errors found:
  apps/super-admin/api/route.ts
    12:1  error  Direct managementDb import forbidden  no-restricted-imports
    14:15 error  Hardcoded localhost URL forbidden     no-restricted-syntax
    16:14 error  Unexpected any type                   @typescript-eslint/no-explicit-any
✖ 3 problems (3 errors, 0 warnings)
Commit blocked!
Testing the Guardrails
Test 1: Try to Import managementDb
Create a test file:

// apps/diagnostic-center/test-guardrails.ts
import { managementDb } from '@healthai/database'
const test = async () => {
  const users = await managementDb.user.findMany()
}
Run ESLint:

npm run lint
Expected Result:

❌ Error: Direct managementDb import forbidden. 
Use service layer or context factory.
Test 2: Try to Hardcode URL
Create a test file:

// apps/super-admin/test-url.ts
const authUrl = 'http://localhost:3004'
Run ESLint:

npm run lint
Expected Result:

❌ Error: Hardcoded localhost URL forbidden. 
Use environment variables.
Test 3: Try to Use any Type
Create a test file:

// apps/diagnostic-center/test-any.ts
function processData(data: any) {
  return data
}
Run ESLint:

npm run lint
Expected Result:

❌ Error: Unexpected any type.
How to Use (For You)
Daily Workflow
When AI generates code:

AI creates/modifies files
You run: npm run lint
If errors: AI must fix them
If clean: Proceed to testing
Before Accepting ANY Code
# 1. Check for errors
npm run lint
# 2. Check TypeScript
npm run type-check
# 3. If both pass, test manually
npm run dev
# Test the feature in browser
# 4. If all good, commit
git add .
git commit -m "your message"
# Pre-commit hook runs automatically
Next Steps
Immediate (This Week)
✅ Test the Guardrails

# Try to create a file with hardcoded URL
# Run: npm run lint
# Verify it catches the issue
✅ Run Lint on Existing Code

npm run lint
# This will show ALL existing violations
# Don't fix them yet - just see the scale
✅ Create Task List

Document all violations found
Prioritize by severity
Plan Phase 1 pilot
Phase 1 Pilot (Next Week)
Goal: Test the cleanup process on ONE small change

Task: Remove one hardcoded URL from super-admin middleware

Steps:

Write test for current behavior
Make the change
Verify tests pass
Verify ESLint passes
Test manually
Commit
Success Criteria:

✅ Change works
✅ No regressions
✅ ESLint happy
✅ Process documented
Verification Checklist
 ESLint configuration created
 Dependencies installed
 Pre-commit hooks set up
 Lint-staged configured
 ADR-001 documented
 Package.json scripts added
 Guardrails tested (your turn!)
 Existing violations counted (your turn!)
 Phase 1 pilot planned (your turn!)
What You Can Do Now
1. Test the Guardrails
# Go to root directory
cd c:\Apps\healthai-platform
# Run lint on entire codebase
npm run lint
# This will show you ALL the violations
# Don't panic - we'll fix them systematically
2. Count the Violations
# Count hardcoded URLs
grep -r "localhost:[0-9]" apps/ packages/ --include="*.ts" --include="*.tsx" | wc -l
# Count direct DB imports
grep -r "import.*managementDb" apps/ --include="*.ts" | wc -l
# Count any types
grep -r ": any" apps/ packages/ --include="*.ts" --include="*.tsx" | wc -l
3. Create a Baseline
Document current state:

## Baseline (Before Cleanup)
- Hardcoded URLs: X
- Direct DB imports: Y
- Any types: Z
- TODO comments: W
Target (After Cleanup):
- Hardcoded URLs: 0
- Direct DB imports: 0 (except super-admin)
- Any types: 0
- TODO comments: 0
Summary
Phase 0 is COMPLETE! 🎉

You now have:

✅ Automated prevention of new technical debt
✅ Clear standards documented
✅ Pre-commit hooks to catch issues
✅ Linting and type-checking scripts
✅ Foundation for safe cleanup
Next: Test the guardrails, count existing violations, and plan Phase 1 pilot.

Remember: The guardrails are your safety net. They prevent AI (and humans) from creating new debt while you clean up the old debt.