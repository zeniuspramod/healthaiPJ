Non-Technical Founder's Guide to Safe AI-Driven Cleanup
For: Product owners/founders managing AI coding agents
Goal: Clean up technical debt safely without being a developer
Challenge: How to supervise AI agents effectively

Your Role: The Architect, Not the Builder
You don't need to write code. You need to:

✅ Set clear standards (what good looks like)
✅ Supervise AI agents (verify they follow standards)
✅ Verify outcomes (does it work? is it better?)
✅ Make decisions (when to proceed, when to stop)
Think of yourself as a construction manager - you don't lay bricks, but you ensure the house is built correctly.

Phase 0: Set Up Your Supervision System (Week 1)
Step 1: Hire/Engage a Senior Developer (Part-Time Consultant)
Why: You need someone to set up the guardrails once. After that, you can supervise AI agents yourself.

What they'll do (one-time setup, ~20 hours):

Set up ESLint rules
Configure testing framework
Write 10-15 critical integration tests
Create code review checklist
Set up CI/CD pipeline
Document platform standards
Cost: ~$2,000-4,000 (one-time)

After this: You can manage AI agents yourself with the guardrails in place.

Step 2: Create Your AI Agent Supervision Checklist
Use this checklist for every AI-generated change:

## AI Agent Output Checklist
### Before Accepting ANY Code from AI:
#### 1. Size Check
- [ ] Changes are small (<100 lines)
- [ ] Only ONE thing changed (not multiple features)
- [ ] I understand what changed (AI explained it clearly)
#### 2. Tests Check
- [ ] AI wrote tests FIRST
- [ ] Tests pass (green checkmarks in terminal)
- [ ] AI showed me the test output
#### 3. No Forbidden Patterns
- [ ] No "localhost" in the code
- [ ] No "TODO" comments
- [ ] No "any" types (TypeScript)
- [ ] Uses service layer (not direct database)
#### 4. Verification
- [ ] I ran the app and tested the feature manually
- [ ] Feature works as before
- [ ] No error messages in console
- [ ] AI provided verification steps
#### 5. Documentation
- [ ] AI explained what changed and why
- [ ] I understand the change
- [ ] Change is documented in commit message
### Red Flags (STOP and Get Expert Review):
- ❌ AI changed >100 lines
- ❌ AI says "I refactored the entire..."
- ❌ AI can't explain what changed
- ❌ Tests don't pass
- ❌ App doesn't work after change
- ❌ AI added new dependencies
- ❌ AI changed database schema
Your AI Agent Prompting Template
Template 1: For Small, Safe Changes
You are helping clean up technical debt in a production healthcare platform.
I am a non-technical founder supervising this work.
**CRITICAL RULES**:
1. Make ONLY the specific change I request
2. Keep changes under 50 lines
3. Write tests BEFORE making changes
4. Explain every change in simple terms
5. Show me how to verify it works
**Task**: [Your specific request]
**Required Output Format**:
### 1. What I'm Changing (Explain Like I'm 5)
[Simple explanation of what you're doing]
### 2. Tests (Show Me It Works)
```typescript
// Test code here
[Explain what this test does in plain English]

3. The Change
// Changed code here
[Explain what changed and why]

4. How to Verify
Step 1: [Exact command to run] Step 2: [What to look for] Step 3: [How to test manually]

5. Rollback Plan
If something breaks: [Exact steps to undo]

Example Request: "Remove the hardcoded 'http://localhost:3004' from super-admin/middleware.ts and use an environment variable instead"

---
## Step-by-Step: Your First Supervised Cleanup
### Example: Removing One Hardcoded URL
#### Step 1: Give AI the Task
**Your Prompt**:
I want to remove the hardcoded URL 'http://localhost:3004' from apps/super-admin/middleware.ts line 24 and replace it with an environment variable.

Follow the template I provided. Keep changes under 50 lines. Write tests first.

#### Step 2: Review AI's Response
**Good AI Response** ✅:
```markdown
### 1. What I'm Changing
I'm replacing the hardcoded URL with an environment variable so the 
app can work in different environments (development, staging, production).
### 2. Tests
// Test that middleware redirects when auth token is missing
test('redirects to auth gateway when no token', async () => {
  const request = new NextRequest('http://localhost:3000/dashboard')
  const response = await middleware(request)
  expect(response.status).toBe(307) // Redirect
  expect(response.headers.get('location')).toContain('login')
})
This test checks that the middleware still redirects users to login 
when they don't have an auth token.
### 3. The Change
Before:
const authGatewayUrl = 'http://localhost:3004'
After:
const authGatewayUrl = process.env.NEXT_PUBLIC_AUTH_GATEWAY_URL
if (!authGatewayUrl) {
  throw new Error('NEXT_PUBLIC_AUTH_GATEWAY_URL is not configured')
}
I added a check to make sure the environment variable is set.
### 4. How to Verify
Step 1: Run tests
npm run test
Step 2: Add to .env file
NEXT_PUBLIC_AUTH_GATEWAY_URL=http://localhost:3004
Step 3: Start the app
npm run dev
Step 4: Try to access http://localhost:3000/dashboard
You should be redirected to login
### 5. Rollback Plan
git revert HEAD
Bad AI Response ❌:

I've refactored the entire middleware system to use a new pattern.
Changed 15 files, 500 lines.
[No tests]
[No explanation]
[No verification steps]
Your Action: ❌ REJECT this. Ask AI to follow the template.

Step 3: Verify the Change Yourself
You don't need to understand the code. Just follow the steps:

# 1. Run tests (copy-paste from AI's response)
npm run test
# Look for: ✓ All tests passed (green checkmarks)
# Red flag: ✗ Tests failed (red X marks)
# 2. Add environment variable (copy-paste from AI)
# Open .env file, add the line AI provided
# 3. Start the app
npm run dev
# 4. Test manually (follow AI's steps)
# Open browser, go to the URL, verify it works
Checklist:

 Tests show green checkmarks
 App starts without errors
 Manual test works as described
 No error messages in terminal
If all checked: ✅ Accept the change
If any unchecked: ❌ Reject and ask AI to fix

Step 4: Document and Move On
# Commit the change (AI should provide this)
git add .
git commit -m "refactor: replace hardcoded auth gateway URL with env var"
# Move to next small change
Quality Gates: When to Proceed vs Stop
✅ Proceed When:
AI followed the template
Changes are small (<100 lines)
Tests pass (green checkmarks)
You tested manually and it works
AI explained clearly
You understand what changed
⚠️ Get Expert Review When:
Changes are >100 lines
AI changed database schema
AI added new dependencies
Tests fail
You don't understand the change
AI says "I refactored the entire..."
🛑 STOP Immediately When:
App doesn't work after change
Tests fail and AI can't fix
AI is making changes you didn't request
Error messages appear
Users report issues
Your Weekly Supervision Routine
Monday: Plan the Week
## This Week's Goals
1. Remove 5 hardcoded URLs from super-admin
2. Add tests for auth-gateway login flow
3. Extract duplicate code from diagnostic-center
## Success Criteria
- All changes <100 lines each
- All tests pass
- Manual testing confirms functionality
- No production issues
Tuesday-Thursday: Supervise AI
For each task:

Give AI the task using template
Review AI's response against checklist
Run tests (copy-paste commands)
Test manually
Accept or reject
Repeat
Time commitment: ~2 hours/day

Friday: Review and Verify
## Week Review
### Completed
- [x] Removed 5 hardcoded URLs
- [x] Added 3 tests
- [x] Extracted 2 duplicate components
### Metrics
- Tests passing: 45/45 ✅
- App working: Yes ✅
- Production errors: 0 ✅
- Code reduced: 150 lines ✅
### Issues
- None
### Next Week
- Continue with next 5 URLs
- Add more tests
Tools You Can Use (No Coding Required)
1. GitHub Desktop
Visual interface for Git
See what changed (red = deleted, green = added)
Easy to rollback changes
2. VS Code
Open files and see changes
Run terminal commands (copy-paste)
See test results
3. Browser DevTools
Open Console (F12)
Look for red error messages
Verify features work
4. Checklist Apps
Notion, Trello, or simple spreadsheet
Track each change
Mark as done when verified
Red Flags: When AI is Going Off Track
🚩 Red Flag #1: AI Makes Large Changes
AI says:

I've refactored the entire authentication system across all portals.
Changed 50 files, 2000 lines.
Your response:

STOP. This is too large. Break it down into 10 smaller tasks, 
each changing <100 lines. Start with the smallest, safest change.
🚩 Red Flag #2: AI Doesn't Write Tests
AI says:

Here's the code change. I'll add tests later.
Your response:

STOP. Tests must come FIRST. Write tests for the current behavior,
then make the change, then verify tests still pass.
🚩 Red Flag #3: AI Can't Explain Simply
AI says:

I refactored the middleware to use a higher-order function pattern
with dependency injection and...
Your response:

Explain this in simple terms. What problem does this solve?
Why is it better than before? What could go wrong?
🚩 Red Flag #4: Tests Fail
AI says:

Some tests are failing but that's expected because...
Your response:

STOP. All tests must pass. Fix the failing tests or revert the change.
No exceptions.
Emergency Procedures (For You)
If Something Breaks in Production
Don't Panic. Follow These Steps:

# 1. Rollback immediately (copy-paste this)
git log --oneline  # See recent changes
git revert [commit-hash]  # Undo the last change
git push  # Deploy the rollback
# 2. Notify users (if needed)
# Post status update
# 3. Ask AI to explain
"What broke? Why? How do we fix it properly?"
# 4. Get expert help
# Call your part-time consultant
If Tests Keep Failing
# 1. Don't accept the change
# Tell AI: "Tests must pass. Fix or revert."
# 2. If AI can't fix after 2 tries
# Get expert review
# 3. Move to a different task
# Don't get stuck on one issue
Measuring Success (Non-Technical Metrics)
Weekly Metrics You Can Track
## Week X Progress
### Completed Tasks
- Tasks completed: 8/10
- Tasks verified: 8/8
- Tasks rolled back: 0
### Quality
- Tests passing: 100% ✅
- App working: Yes ✅
- Manual tests passed: 8/8 ✅
### Velocity
- Lines removed: 250
- Lines added: 100
- Net reduction: 150 lines ✅
### Issues
- Production errors: 0 ✅
- User complaints: 0 ✅
- Rollbacks needed: 0 ✅
Monthly Review
## Month X Summary
### Progress
- Hardcoded URLs removed: 20/72 (28%)
- Test coverage: 45% → 52% ✅
- Code reduced: 1,200 lines ✅
### Quality
- Production incidents: 0 ✅
- Rollbacks: 0 ✅
- User satisfaction: Maintained ✅
### Learnings
- What worked well
- What didn't work
- Process improvements
### Next Month Goals
- Remove remaining 52 URLs
- Increase test coverage to 60%
- Extract duplicate components
Your Supervision Workflow (Daily)
Morning (30 minutes)
1. Review yesterday's changes
   - Check if app still works
   - Check error logs
   - Verify tests still pass
2. Plan today's tasks
   - Pick 2-3 small tasks
   - Prepare prompts for AI
Afternoon (1-2 hours)
3. Supervise AI (per task)
   - Give AI the task
   - Review response against checklist
   - Run tests (copy-paste commands)
   - Test manually
   - Accept or reject
   
4. Document progress
   - Update tracking sheet
   - Note any issues
Evening (15 minutes)
5. Final verification
   - App still working?
   - Tests still passing?
   - Any error messages?
6. Commit if all good
   - Or rollback if issues
When to Get Expert Help
Situations That Need Expert Review:
Database Changes

AI wants to modify database schema
AI wants to add/remove tables
AI wants to change data types
Authentication Changes

AI wants to modify login flow
AI wants to change session handling
AI wants to update security
Infrastructure Changes

AI wants to add new services
AI wants to change deployment
AI wants to modify server setup
Large Refactorings

AI wants to change >100 lines
AI wants to restructure folders
AI wants to change architecture
Repeated Failures

Tests keep failing
App keeps breaking
AI can't fix issues
Cost: ~$500-1,000 per expert review (4-8 hours)

Recommended Approach for You
Option 1: Hybrid (Recommended)
Setup (One-time, with expert):

Week 1: Expert sets up guardrails ($2-4k)
Week 2: Expert trains you on supervision ($1-2k)
Execution (You + AI):

Weeks 3-32: You supervise AI agents (2 hrs/day)
Monthly expert reviews ($500/month)
Total Cost: ~$10-15k over 8 months
Your Time: 2 hours/day
Risk: Low (guardrails + expert oversight)

Option 2: Fully Managed
Hire a tech lead to manage the cleanup:

They supervise AI agents
They review all changes
You review weekly progress
Total Cost: ~$40-60k (full-time for 8 months)
Your Time: 2 hours/week
Risk: Very low

Option 3: DIY (Not Recommended)
You supervise AI agents alone:

No expert setup
No guardrails
High risk of breaking things
Total Cost: $0
Your Time: 4+ hours/day
Risk: Very high ❌

Conclusion: Your Action Plan
This Week:
Day 1-2: Find a senior developer for guardrail setup

Post on Upwork/Toptal
Budget: $2-4k for 20 hours
Deliverable: Guardrails + training
Day 3-4: Get trained on supervision

Learn the checklist
Practice with 1-2 small changes
Understand the tools
Day 5: Start supervising AI

Pick smallest, safest task
Follow the template
Verify thoroughly
Next Month:
Supervise 2-3 small changes per day
Weekly reviews with expert ($500)
Track metrics
Adjust process
Success Looks Like:
✅ You understand what AI is doing
✅ You can verify changes work
✅ You catch issues before production
✅ App keeps working
✅ Debt decreases steadily
✅ No new debt created
Remember: You're the quality gatekeeper, not the coder. Your job is to ensure AI follows standards, not to write code yourself.