# Quick Reference: Safe AI Refactoring

## 🎯 The Problem
AI creates divergent implementations:
```
Schema (10 fields) → Service (different) → API (different) → Frontend (different)
```

## ✅ The Solution
Force single source of truth:
```
Schema (10 fields) → Service (same 10) → API (same 10) → Frontend (same 10)
```

---

## 🛡️ Safety Checklist (Use for Every API)

### Before Refactoring
- [ ] Create integration test (captures current behavior)
- [ ] Test passes with current code
- [ ] Document current behavior (DB ops, logic, side effects)
- [ ] Extract schema types from Prisma

### During Refactoring
- [ ] Service uses ONLY schema types
- [ ] Service copies EXACT logic from behavior doc
- [ ] API uses service (no raw DB)
- [ ] API contract unchanged (same request/response)
- [ ] TypeScript compiles

### After Refactoring
- [ ] Integration test still passes
- [ ] Manual testing confirms identical behavior
- [ ] No new fields added
- [ ] No behavior changes
- [ ] Human review approved

---

## 🚨 Red Flags - Stop If You See

1. ❌ New fields not in schema
2. ❌ Different logic than current behavior
3. ❌ Changed API response format
4. ❌ Tests failing
5. ❌ TypeScript errors
6. ❌ "Improved" behavior without approval

**If ANY red flag → STOP, ROLLBACK, FIX**

---

## 📝 AI Agent Prompt (Copy-Paste)

```
TASK: Refactor [API_PATH]

PHASE 1: CAPTURE
1. Read current code
2. Read Prisma schema
3. Document current behavior
4. Create integration test
5. Test must pass

PHASE 2: SERVICE
1. Generate types from schema
2. Create/update service using ONLY schema types
3. Copy EXACT logic from behavior doc
4. Use transactions
5. Write unit tests

PHASE 3: REFACTOR
1. Replace DB with service
2. Keep same request format
3. Keep same response format
4. Keep same errors
5. Test must still pass

CONSTRAINTS:
- NO new fields
- NO behavior changes
- NO API contract changes
- USE ONLY schema fields
- COPY EXACT logic

GATES:
- [ ] TypeScript compiles
- [ ] Tests pass
- [ ] Manual test identical
- [ ] Human approved
```

---

## 🎓 Key Principles

1. **Schema is Truth** - Everything else must match
2. **Test First** - Capture before changing
3. **Incremental** - One API at a time
4. **Verify Everything** - Multiple gates
5. **Rollback Ready** - Easy to undo

---

## 📊 Success Metrics

| Metric | Target |
|--------|--------|
| Tests Passing | 100% |
| Behavior Changes | 0 |
| New Bugs | 0 |
| Schema Mismatches | 0 |
| Time per API | <4 hours |

---

## 🚀 Start Here

1. **Read:** `AI_AGENT_SAFETY_PROTOCOL.md`
2. **Run:** Pilot with `/api/tests`
3. **Verify:** All gates pass
4. **Proceed:** If pilot succeeds

---

## 📞 When to Ask for Help

- Tests fail after refactoring
- TypeScript won't compile
- Behavior changed unexpectedly
- AI invented new fields
- Process taking >6 hours per API

---

**Keep this handy during refactoring!**
