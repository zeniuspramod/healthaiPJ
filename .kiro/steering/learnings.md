# Dental Portal Development Learnings

**Purpose:** Capture lessons learned during dental portal development

**Last Updated:** 2026-02-01

---

## Overview

This is a living document that captures lessons learned, best practices discovered, and mistakes to avoid during dental portal development. Each entry should include:

- **What happened** - The situation or problem
- **What we learned** - The lesson or insight
- **Action taken** - How we addressed it
- **Recommendation** - How to avoid/apply in future

---

## Template for New Entries

```markdown
### [Date] - [Feature/Area] - [Brief Title]

**Context:**
[Describe the situation, feature being built, or problem encountered]

**What Happened:**
[Describe what went wrong or what was discovered]

**Root Cause:**
[Why did this happen? What was the underlying issue?]

**Solution:**
[How was it resolved?]

**Lesson Learned:**
[What did we learn from this?]

**Action Items:**

- [ ] Update documentation
- [ ] Update templates
- [ ] Update steering documents
- [ ] Share with team

**Tags:** #performance #security #ux #architecture #testing
```

---

## Learnings Log

<!-- New entries go here, most recent first -->

---

## Example Entry (For Reference)

### 2026-02-01 - Foundation Setup - Authentication Pattern

**Context:**
Setting up authentication for dental portal using centralized healthai auth gateway.

**What Happened:**
Initially considered implementing custom authentication, but discovered existing centralized auth pattern used by diagnostic portal.

**Root Cause:**
Lack of awareness of existing authentication infrastructure across portals.

**Solution:**
Adopted `@healthai/proxy` package with `createAuthGatewayProxy()` function. This provides:

- Centralized authentication via healthai
- Automatic session validation
- User context via headers (x-user-id, x-tenant-id, etc.)
- Tenant isolation enforcement

**Lesson Learned:**
Always review existing portal implementations before building new features. The platform has established patterns that should be reused.

**Action Items:**

- [x] Document authentication pattern in dental-ui-patterns.md
- [x] Update API standards to reference centralized auth
- [ ] Create authentication example in templates

**Tags:** #architecture #authentication #reuse

---

## Categories

### Architecture Decisions

<!-- Entries related to architectural choices -->

### Performance Optimizations

<!-- Entries related to performance improvements -->

### Security Issues

<!-- Entries related to security vulnerabilities or fixes -->

### UX Improvements

<!-- Entries related to user experience enhancements -->

### Testing Strategies

<!-- Entries related to testing approaches -->

### Database Patterns

<!-- Entries related to database design or queries -->

### API Design

<!-- Entries related to API patterns -->

### Common Mistakes

<!-- Entries about mistakes to avoid -->

---

## Quick Reference

### Most Important Lessons

1. **Always enforce tenant isolation** - Every database query must filter by tenantId
2. **Use service layer pattern** - Never access database directly from API routes
3. **Validate all inputs** - Use Zod schemas for runtime validation
4. **Test isolation** - Dental services must not import hospital/diagnostic services
5. **Authentication via healthai** - Use centralized auth, don't build custom

### Common Pitfalls

1. **Forgetting tenant isolation** - Results in data leakage across tenants
2. **Direct database access** - Bypasses business logic and validation
3. **Cross-domain imports** - Breaks isolation and creates coupling
4. **Missing error handling** - Leads to poor user experience
5. **Hardcoded values** - Makes configuration inflexible

---

## Contributing

When adding a new learning:

1. Use the template above
2. Be specific and actionable
3. Include code examples if relevant
4. Tag appropriately for easy searching
5. Update relevant documentation
6. Share with team in standup/review

---

## Review Schedule

- **Weekly:** Review new entries in team meeting
- **Monthly:** Identify patterns and update steering documents
- **Quarterly:** Major review and consolidation

---

## Updates Log

- **2026-02-01:** Template created
- **Next Review:** After first feature completed
