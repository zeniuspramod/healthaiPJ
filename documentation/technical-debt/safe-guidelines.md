Safe Technical Debt Cleanup Strategy
Purpose: Ensure technical debt cleanup doesn't break functionality or create new debt
Context: Codebase was AI-generated (Gemini/Claude) without proper guardrails
Challenge: How to clean up safely while preventing future debt accumulation

The Root Problem: Why AI Agents Created This Debt
1. Lack of Enforced Standards
❌ No linting rules to prevent hardcoded values
❌ No architectural decision records (ADRs)
❌ No code review process
❌ No automated checks for common anti-patterns
2. No Test Coverage
❌ AI can't verify changes don't break functionality
❌ No regression detection
❌ No confidence in refactoring
3. Incremental Drift
Each AI session added slightly different patterns
No enforcement of consistency
"It works" was the only success criteria
Safe Cleanup Strategy: The 5-Layer Defense
Layer 1: Establish Guardrails FIRST (Before Any Cleanup)
1.1 Create Comprehensive Test Suite
Why: Tests are your safety net. Without them, you're flying blind.

Action Plan:

// Step 1: Add test infrastructure
// packages/testing/src/setup.ts
export const testConfig = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/setup.ts'],
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'lib/**/*.{ts,tsx}',
    '!**/*.test.{ts,tsx}',
    '!**/*.d.ts'
  ],
  coverageThreshold: {
    global: {
      statements: 60,
      branches: 60,
      functions: 60,
      lines: 60
    }
  }
}
// Step 2: Write integration tests for critical paths FIRST
// apps/diagnostic-center/__tests__/critical-flows.test.ts
describe('Critical User Flows', () => {
  describe('Patient Registration → Lab Order → Result Entry', () => {
    it('should complete full workflow without errors', async () => {
      // 1. Register patient
      const patient = await registerPatient({ ... })
      expect(patient.id).toBeDefined()
      
      // 2. Create lab order
      const order = await createLabOrder({ patientId: patient.id, ... })
      expect(order.status).toBe('pending')
      
      // 3. Collect sample
      const sample = await collectSample({ orderId: order.id })
      expect(sample.status).toBe('collected')
      
      // 4. Enter results
      const result = await enterResults({ orderId: order.id, ... })
      expect(result.status).toBe('completed')
      
      // 5. Verify result is accessible
      const retrieved = await getResult(result.id)
      expect(retrieved).toMatchObject(result)
    })
  })
})
Coverage Targets:

✅ Critical user flows: 100%
✅ API routes: 80%
✅ Services: 70%
✅ Components: 60%
1.2 Add Linting & Static Analysis
Why: Prevent new debt from being introduced.

// .eslintrc.js
module.exports = {
  extends: ['next/core-web-vitals', 'plugin:@typescript-eslint/recommended'],
  rules: {
    // Prevent hardcoded values
    'no-restricted-syntax': [
      'error',
      {
        selector: "Literal[value=/localhost/]",
        message: 'Hardcoded localhost URLs are not allowed. Use environment variables.'
      },
      {
        selector: "Literal[value=/http:\\/\\//]",
        message: 'Hardcoded HTTP URLs are not allowed. Use environment variables.'
      }
    ],
    
    // Prevent direct database access
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: ['@healthai/database'],
            importNames: ['managementDb', 'diagnosticDb'],
            message: 'Direct database access is not allowed. Use service layer.'
          }
        ]
      }
    ],
    
    // Require explicit return types
    '@typescript-eslint/explicit-function-return-type': 'warn',
    
    // Prevent any types
    '@typescript-eslint/no-explicit-any': 'error',
    
    // Prevent console.log in production
    'no-console': ['warn', { allow: ['warn', 'error'] }],
    
    // Prevent TODO comments
    'no-warning-comments': ['warn', { terms: ['TODO', 'FIXME', 'HACK'] }]
  }
}
1.3 Add Pre-commit Hooks
// package.json
{
  "husky": {
    "hooks": {
      "pre-commit": "lint-staged"
    }
  },
  "lint-staged": {
    "*.{ts,tsx}": [
      "eslint --fix",
      "prettier --write",
      "vitest related --run"
    ]
  }
}
1.4 Create Architecture Decision Records (ADRs)
# ADR-001: Service Layer Pattern
## Status
Accepted
## Context
We need consistent data access patterns across all portals.
## Decision
All database access MUST go through service layer. Direct database access is prohibited.
## Consequences
- ✅ Testable: Services can be mocked
- ✅ Consistent: Same patterns everywhere
- ✅ Maintainable: Business logic in one place
- ❌ More boilerplate: Need to create services
## Enforcement
- ESLint rule prevents direct DB imports
- Code review checklist requires service usage
- CI fails if service layer is bypassed
Layer 2: Incremental Cleanup with Verification
2.1 The "Test → Refactor → Verify" Cycle
Never refactor without tests!

# WRONG: Refactor first, test later
git checkout -b refactor/remove-hardcoded-urls
# ... make changes ...
# ... hope nothing breaks ...
# RIGHT: Test first, refactor, verify
git checkout -b refactor/remove-hardcoded-urls
# 1. Write tests for current behavior
npm run test:write -- apps/super-admin/middleware.test.ts
# 2. Verify tests pass with current code
npm run test
# 3. Make ONE small change
# Edit: middleware.ts - replace one hardcoded URL
# 4. Verify tests still pass
npm run test
# 5. Run app manually and verify functionality
npm run dev
# Test the specific feature you changed
# 6. Commit
git add .
git commit -m "refactor: replace hardcoded auth gateway URL with env var"
# 7. Repeat for next change
2.2 Small, Atomic Changes
Bad Approach (AI agent style):

❌ "Refactor entire auth-gateway portal" (500 files changed)
Good Approach (Human-supervised):

✅ "Replace hardcoded URL in middleware.ts" (1 file, 5 lines)
✅ "Extract validation schema for login route" (2 files, 30 lines)
✅ "Add tests for getCurrentUser helper" (1 file, 50 lines)
Rule: Each PR should change <100 lines of production code.

2.3 Feature Flags for Risky Changes
// For major refactorings, use feature flags
// lib/feature-flags.ts
export const FeatureFlags = {
  useNewAuthMiddleware: process.env.FEATURE_NEW_AUTH_MIDDLEWARE === 'true',
  useServiceLayer: process.env.FEATURE_SERVICE_LAYER === 'true',
}
// middleware.ts
import { FeatureFlags } from '@/lib/feature-flags'
export async function middleware(request: NextRequest) {
  if (FeatureFlags.useNewAuthMiddleware) {
    return newAuthMiddleware(request)
  }
  return legacyAuthMiddleware(request) // Keep old code until verified
}
Layer 3: AI Agent Constraints
3.1 Strict Prompting Template
When using AI for cleanup, use this template:

# Task: [Specific, small task]
## Context
- File: [exact file path]
- Lines: [specific line numbers]
- Current behavior: [describe what it does now]
- Desired behavior: [describe what it should do]
## Constraints
1. ✅ MUST write tests BEFORE making changes
2. ✅ MUST use existing service layer (no direct DB access)
3. ✅ MUST use environment variables (no hardcoded values)
4. ✅ MUST follow existing patterns in this file
5. ✅ MUST keep changes under 50 lines
6. ❌ DO NOT refactor unrelated code
7. ❌ DO NOT change function signatures without updating all callers
8. ❌ DO NOT add new dependencies without approval
## Verification Steps
1. Run existing tests: `npm run test`
2. Run new tests: `npm run test -- [test file]`
3. Start dev server: `npm run dev`
4. Manually test: [specific user action to verify]
5. Check for regressions: [list related features to check]
## Success Criteria
- [ ] All existing tests pass
- [ ] New tests added and passing
- [ ] No ESLint errors
- [ ] No TypeScript errors
- [ ] Manual testing confirms functionality works
- [ ] Code review checklist completed
3.2 Code Review Checklist (For AI-Generated Code)
## Code Review Checklist
### Architecture
- [ ] Uses service layer (no direct DB access)
- [ ] Follows established patterns
- [ ] No hardcoded values
- [ ] Proper error handling
- [ ] Consistent with ADRs
### Quality
- [ ] TypeScript strict mode compliant
- [ ] No `any` types
- [ ] Proper type annotations
- [ ] No console.log statements
- [ ] No TODO/FIXME comments
### Testing
- [ ] Unit tests added/updated
- [ ] Integration tests pass
- [ ] Manual testing completed
- [ ] Edge cases covered
### Security
- [ ] Input validation present
- [ ] No SQL injection risks
- [ ] No XSS vulnerabilities
- [ ] Proper authentication checks
### Performance
- [ ] No N+1 queries
- [ ] Proper pagination
- [ ] No unnecessary re-renders
- [ ] Efficient algorithms
Layer 4: Continuous Verification
4.1 Automated Regression Testing
# .github/workflows/regression-tests.yml
name: Regression Tests
on:
  pull_request:
    branches: [main, develop]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      
      - name: Run unit tests
        run: npm run test
      
      - name: Run integration tests
        run: npm run test:integration
      
      - name: Check test coverage
        run: npm run test:coverage
        
      - name: Fail if coverage drops
        run: |
          COVERAGE=$(cat coverage/coverage-summary.json | jq '.total.lines.pct')
          if (( $(echo "$COVERAGE < 60" | bc -l) )); then
            echo "Coverage dropped below 60%"
            exit 1
          fi
      
      - name: Run E2E tests
        run: npm run test:e2e
      
      - name: Check for hardcoded values
        run: |
          if grep -r "localhost:[0-9]" apps/ --include="*.ts" --include="*.tsx" --exclude="*.test.ts"; then
            echo "Found hardcoded localhost URLs"
            exit 1
          fi
4.2 Smoke Tests After Deployment
// scripts/smoke-tests.ts
/**
 * Run after each deployment to verify critical functionality
 */
async function runSmokeTests() {
  const tests = [
    {
      name: 'Auth Gateway - Login',
      test: async () => {
        const response = await fetch(`${AUTH_GATEWAY_URL}/api/auth/login`, {
          method: 'POST',
          body: JSON.stringify({ email: 'test@example.com', password: 'test' })
        })
        return response.status === 200 || response.status === 401
      }
    },
    {
      name: 'Diagnostic Center - Dashboard',
      test: async () => {
        const response = await fetch(`${DIAGNOSTIC_URL}/api/dashboard/stats`)
        return response.status === 200 || response.status === 401
      }
    },
    // ... more critical endpoints
  ]
  
  for (const test of tests) {
    const passed = await test.test()
    if (!passed) {
      throw new Error(`Smoke test failed: ${test.name}`)
    }
  }
}
Layer 5: Documentation & Knowledge Transfer
5.1 Platform Standards Document
# HealthAI Platform Standards
## Architecture Patterns
### Data Access
✅ **DO**: Use service layer
```typescript
const { db } = await getDiagnosticTenantContext(tenantId)
const orders = await LabOrderService.findMany(db, { ... })
❌ DON'T: Direct database access

const orders = await managementDb.labOrder.findMany({ ... })
Configuration
✅ DO: Use environment variables

const url = process.env.AUTH_GATEWAY_URL
if (!url) throw new Error('AUTH_GATEWAY_URL not configured')
❌ DON'T: Hardcode values

const url = 'http://localhost:3004'
Error Handling
✅ DO: Use standardized errors

throw new APIError('NOT_FOUND', 'Patient not found', 404)
❌ DON'T: Return raw errors

return new NextResponse(error.message, { status: 500 })
Code Review Standards
Required for ALL PRs
Tests added/updated
ESLint passes
TypeScript strict mode
Manual testing completed
No hardcoded values
Service layer used
Proper error handling
Auto-Reject Criteria
Direct database access
Hardcoded URLs
Missing tests
any types
console.log statements
TODO comments
#### 5.2 Onboarding Checklist (For AI Agents & Humans)
```markdown
# Developer Onboarding Checklist
Before making ANY changes:
## Setup
- [ ] Read Platform Standards document
- [ ] Review all ADRs
- [ ] Set up pre-commit hooks
- [ ] Configure ESLint
- [ ] Run test suite locally
## Understanding
- [ ] Understand service layer pattern
- [ ] Understand multi-tenant architecture
- [ ] Understand authentication flow
- [ ] Know where to find existing patterns
## First PR
- [ ] Make a small, non-critical change
- [ ] Write tests first
- [ ] Get code review
- [ ] Learn from feedback
## Never
- [ ] Never bypass service layer
- [ ] Never hardcode values
- [ ] Never skip tests
- [ ] Never commit without running tests
- [ ] Never make large PRs (>100 lines)
Cleanup Execution Plan
Phase 0: Preparation (Week 1)
Goal: Establish guardrails before any cleanup

✅ Add ESLint rules (prevent hardcoded values, direct DB access)
✅ Add pre-commit hooks
✅ Write integration tests for critical flows
✅ Create ADRs for architectural patterns
✅ Document platform standards
✅ Set up CI/CD with regression tests
Success Criteria: No cleanup starts until all guardrails are in place

Phase 1: Pilot Cleanup (Week 2)
Goal: Test the process on a small, low-risk change

Pilot Task: Remove hardcoded URLs from super-admin middleware

# 1. Create branch
git checkout -b pilot/remove-hardcoded-urls
# 2. Write tests for current behavior
# middleware.test.ts - test that middleware redirects to auth gateway
# 3. Make ONE change
# Replace first hardcoded URL with env var
# 4. Verify tests pass
npm run test
# 5. Manual testing
npm run dev
# Test login flow
# 6. Code review
# Use checklist
# 7. Merge if all checks pass
# 8. Monitor for 24 hours
# Check error logs, user reports
# 9. If successful, repeat for next URL
Lessons Learned: Document what worked, what didn't

Phase 2: Systematic Cleanup (Weeks 3-30)
For EACH cleanup task:

Plan

Identify specific change
Estimate risk (low/medium/high)
Write test plan
Prepare

Write tests for current behavior
Verify tests pass
Create feature flag if high risk
Execute

Make small, atomic change
Run tests after each change
Commit frequently
Verify

All tests pass
ESLint passes
Manual testing
Code review
Deploy

Deploy to staging
Run smoke tests
Monitor for 24 hours
Deploy to production
Monitor

Check error logs
Monitor metrics
Be ready to rollback
AI Agent Usage Guidelines
When to Use AI
✅ Good Use Cases:

Writing boilerplate tests
Extracting duplicate code into functions
Renaming variables/functions
Adding type annotations
Formatting code
Writing documentation
❌ Bad Use Cases:

Large refactorings
Changing architecture
Modifying critical paths
Database migrations
Authentication changes
How to Use AI Safely
# Prompt Template for AI
You are helping clean up technical debt in a production healthcare platform.
**CRITICAL CONSTRAINTS**:
1. Make ONLY the specific change requested
2. Do NOT refactor unrelated code
3. Write tests BEFORE making changes
4. Use existing patterns (no new patterns)
5. Keep changes under 50 lines
6. Explain every change you make
**Task**: [specific task]
**Current Code**: [paste exact code]
**Expected Output**:
1. Tests for current behavior
2. Modified code
3. Tests for new behavior
4. Explanation of changes
5. Verification steps
**Do NOT**:
- Add new dependencies
- Change function signatures
- Modify database schema
- Add new features
- Use `any` types
Metrics & Monitoring
Track These Metrics
// Track cleanup progress
interface CleanupMetrics {
  // Code quality
  hardcodedUrls: number          // Target: 0
  directDbAccess: number         // Target: 0
  todoComments: number           // Target: 0
  testCoverage: number           // Target: >60%
  
  // Safety
  productionErrors: number       // Should not increase
  regressionBugs: number         // Target: 0
  rollbacks: number              // Target: 0
  
  // Progress
  prsCompleted: number
  linesRemoved: number
  linesAdded: number
  netReduction: number           // Target: -23%
}
Weekly Review
# Week X Cleanup Review
## Progress
- PRs merged: X
- Code reduced: X lines
- Test coverage: X% → Y%
## Issues
- Regressions found: X
- Rollbacks needed: X
- Blockers: [list]
## Learnings
- What worked well
- What didn't work
- Process improvements
## Next Week
- Focus areas
- Risk mitigation
- Adjustments needed
Emergency Procedures
If Something Breaks
# 1. Immediate rollback
git revert [commit-hash]
git push
# 2. Notify team
# Post in Slack/Teams
# 3. Root cause analysis
# What broke?
# Why did tests not catch it?
# How to prevent in future?
# 4. Fix forward
# Add tests that would have caught it
# Fix the issue
# Verify thoroughly
# Re-deploy
# 5. Update process
# Add to checklist
# Update ADRs
# Improve tests
Success Criteria
Cleanup is Successful When:
✅ Functionality Preserved

All existing features work
No regressions reported
User satisfaction maintained
✅ Quality Improved

Test coverage >60%
No hardcoded values
No direct DB access
Consistent patterns
✅ Maintainability Enhanced

Code reduced by 23%
Clear documentation
Enforced standards
Easy to onboard new developers
✅ No New Debt Created

ESLint rules prevent anti-patterns
Code review catches issues
CI/CD enforces quality
Continuous monitoring
Conclusion
The Key Insight: Technical debt cleanup is not about speed - it's about safety and sustainability.

The Safe Cleanup Formula
Guardrails FIRST → Small Changes → Continuous Verification → No New Debt
Remember
Never refactor without tests
Make small, atomic changes
Verify after every change
Use AI as a tool, not a decision-maker
Monitor continuously
Be ready to rollback
Final Recommendation
Start with Phase 0 (guardrails) and Phase 1 (pilot). Don't rush into Phase 2 until you've proven the process works and won't create new problems.

Estimated Timeline with Safety Measures:

Phase 0 (Guardrails): 1 week
Phase 1 (Pilot): 1 week
Phase 2 (Cleanup): 25-30 weeks (with safety checks)
Total: 27-32 weeks (vs 25-30 weeks without safety measures)

The extra 2 weeks is insurance against creating new debt and breaking production.