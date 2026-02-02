# Kiro AI Configuration

This directory contains all AI guidance, context, and configuration for the HealthAI platform development.

---

## 📁 Directory Structure

```
.kiro/
├── README.md                    # This file
├── context/                     # Session context & memory
│   ├── current-phase.md         # What we're working on
│   ├── next-steps.md            # Immediate next tasks
│   ├── decisions.md             # Architecture decisions (to be created)
│   ├── feedback-log.md          # Human feedback history (to be created)
│   └── foundation-setup-summary.md  # Current status
│
├── steering/                    # AI guidance documents
│   ├── product.md               # Product overview
│   ├── structure.md             # Project structure
│   ├── tech.md                  # Technology stack
│   ├── dental-isolation.md      # Dental domain isolation
│   ├── conventions.md           # Coding standards (to be created)
│   ├── api-standards.md         # API design patterns (to be created)
│   └── dental/                  # Dental-specific guidance (to be created)
│       ├── dental-workflows.md
│       └── dental-ui-patterns.md
│
├── templates/                   # Code generation templates (to be created)
│   ├── contract.template.ts
│   ├── service-dental.template.ts
│   ├── api-route-dental.template.ts
│   ├── component-dental.template.tsx
│   └── test-contract.template.ts
│
├── checkpoints/                 # Human validation checklists (to be created)
│   ├── contract-review.md
│   ├── scaffold-review.md
│   ├── functional-testing.md
│   ├── ux-validation.md
│   └── final-approval.md
│
└── specs/                       # Feature specifications
    ├── dental-ehr-schema/       # Database schema spec (completed)
    └── dental-api-layer/        # API layer spec (to be created)
```

---

## 🎯 Quick Start for AI Sessions

### Starting a New Session

1. **Read context files:**

   ```
   .kiro/context/current-phase.md
   .kiro/context/next-steps.md
   ```

2. **Read relevant steering:**
   - If working on dental: `.kiro/steering/dental-isolation.md`
   - If working on API: `.kiro/steering/api-standards.md`
   - If working on UI: `.kiro/steering/dental-ui-patterns.md`

3. **Check for decisions:**

   ```
   .kiro/context/decisions.md
   ```

4. **Proceed with next task**

---

## 📋 Current Status

**Phase:** Foundation Setup
**Progress:** 30% complete
**Next:** Create remaining steering documents

**Completed:**

- ✅ Context management system
- ✅ Dental isolation strategy
- ✅ Foundation summary

**In Progress:**

- 🔄 Steering documents
- 🔄 Templates
- 🔄 Checkpoints

**Pending:**

- ⏳ First feature (Patient List)
- ⏳ Second feature (Appointment Calendar)

---

## 🛠️ How to Use This System

### For AI (Me):

**Every Session:**

1. Read `current-phase.md` first
2. Read `next-steps.md` second
3. Read relevant steering files
4. Execute next task
5. Update context files
6. Document learnings

**When Implementing:**

1. Use templates from `.kiro/templates/`
2. Follow patterns in steering files
3. Stop at checkpoints for human review
4. Capture feedback in `feedback-log.md`
5. Update `learnings.md` after each feature

**When Uncertain:**

1. Check steering files first
2. Check existing code patterns
3. Ask human before proceeding
4. Document decision in `decisions.md`

---

### For Human (You):

**Starting Work:**

1. Check `foundation-setup-summary.md` for current status
2. Review any pending decisions in `next-steps.md`
3. Provide feedback or approvals

**During Development:**

1. Review at checkpoints (marked with ✋)
2. Provide feedback in checkpoint files
3. Approve or request changes

**After Features:**

1. Review `learnings.md` updates
2. Suggest template improvements
3. Update steering if needed

---

## 🎨 Development Workflow

```
1. Human: Create UI mockup
   ↓
2. AI: Extract API contract
   ↓
3. ✋ CHECKPOINT: Contract Review
   ↓
4. AI: Generate scaffolding
   ↓
5. ✋ CHECKPOINT: Scaffold Review
   ↓
6. AI: Implement backend + frontend
   ↓
7. ✋ CHECKPOINT: Functional Testing
   ↓
8. ✋ CHECKPOINT: UX Validation
   ↓
9. AI: Implement feedback
   ↓
10. ✋ CHECKPOINT: Final Approval
    ↓
11. AI: Document learnings
    ↓
12. Deploy ✅
```

---

## 📚 Key Documents

### Must Read Before Starting:

1. `.kiro/context/current-phase.md` - Current work
2. `.kiro/steering/dental-isolation.md` - Isolation rules
3. `.kiro/context/next-steps.md` - What to do next

### Reference During Development:

1. `.kiro/steering/conventions.md` - Coding standards
2. `.kiro/steering/api-standards.md` - API patterns
3. `.kiro/templates/` - Code templates

### Update After Completion:

1. `.kiro/steering/learnings.md` - Lessons learned
2. `.kiro/context/decisions.md` - New decisions
3. `.kiro/context/feedback-log.md` - Human feedback

---

## 🚨 Important Rules

### For Dental Development:

1. **NEVER import from hospital or diagnostic services**
2. **ALWAYS use `getDentalTenantContext()`**
3. **ALWAYS extend core services, never duplicate**
4. **ALWAYS stop at checkpoints for human review**
5. **ALWAYS document learnings after each feature**

### For All Development:

1. **Read context files at session start**
2. **Follow templates consistently**
3. **Stop at checkpoints**
4. **Capture feedback**
5. **Update documentation**

---

## 📞 Need Help?

**If AI is stuck:**

- Check steering files for guidance
- Check existing code for patterns
- Ask human for clarification

**If human is stuck:**

- Check `foundation-setup-summary.md`
- Check `next-steps.md`
- Review checkpoint checklists

---

## 🔄 Continuous Improvement

This system improves with each feature:

1. **Capture learnings** after each feature
2. **Update templates** based on feedback
3. **Refine checkpoints** based on what works
4. **Enhance steering** with new patterns
5. **Iterate and improve**

---

## 📊 Success Metrics

**Process Quality:**

- Checkpoints catch issues early
- Minimal rework needed
- Consistent code quality
- Fast development speed

**Code Quality:**

- Test coverage > 80%
- No cross-domain contamination
- Performance targets met
- Accessibility standards met

**Team Efficiency:**

- AI + Human collaboration smooth
- Clear communication
- Fast feedback loops
- Continuous learning

---

## 🎯 Current Focus

**This Week:**

- Complete foundation setup
- Build first feature (Patient List)
- Validate process
- Capture learnings

**Next Week:**

- Build second feature (Appointment Calendar)
- Refine process
- Update templates
- Scale to more features

---

## 📝 Version History

- **2026-02-01:** Initial setup, context system, dental isolation
- **Next Update:** After first feature completion

---

**Last Updated:** 2026-02-01
**Status:** Foundation Setup in Progress
**Next Review:** After first feature deployed
