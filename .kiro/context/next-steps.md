# Next Steps - Dental Portal Development

**Last Updated:** 2026-02-02  
**Current Phase:** Schema Authentication Review  
**Status:** ⚠️ BLOCKER IDENTIFIED - Awaiting Approval

---

## IMMEDIATE ACTION REQUIRED

### 🚨 Critical Blocker

**Issue:** Dental schema is missing `User` model, which blocks administrator authentication.

**Impact:** Cannot create dental tenants, cannot authenticate users, cannot start development.

**Solution:** Add `User` model to dental schema (2-4 hours of work).

**Documents to Read:**

1. `.kiro/context/schema-review-summary.md` - **START HERE** (Executive summary)
2. `.kiro/context/dental-schema-authentication-analysis.md` - Complete technical analysis

---

## Decision Points

### 1. Approve Schema Changes

**Question:** Should we add the `User` model to the dental schema?

**Options:**

- ✅ **YES (RECOMMENDED)** - Add User model, maintain consistency, unblock development
- ❌ NO - Create separate authentication system (not recommended - complex, risky)

**Recommendation:** YES - This is the cleanest solution.

**Approval Checklist:**

- [ ] Add `User` model to dental schema
- [ ] Add `UserSession` model for session management
- [ ] Rename `TenantConfiguration` to `TenantConfig`
- [ ] Define dental staff roles: admin, dentist, hygienist, receptionist, dental_assistant
- [ ] Keep `PatientPortalAccess` separate for patient authentication

---

## Implementation Plan (Once Approved)

### Phase 1: Schema Updates (2-4 hours)

**Step 1: Backup**

```bash
cp packages/database/prisma/dental/schema.prisma packages/database/prisma/dental/schema.prisma.backup
```

**Step 2: Add Models**

- Copy `User` model from diagnostic schema
- Copy `UserSession` model from diagnostic schema
- Adapt for dental-specific roles and relations

**Step 3: Rename Model**

- Change `TenantConfiguration` to `TenantConfig`
- Update `@@map` directive to `tenant_config`

**Step 4: Create Migration**

```bash
npx prisma migrate dev --name add-user-model --schema=packages/database/prisma/dental/schema.prisma
```

**Step 5: Regenerate Client**

```bash
npm run db:generate
```

**Step 6: Test**

```bash
npm run test -- packages/database
```

### Phase 2: Service Layer Updates (1-2 hours)

**Files to Update:**

1. `packages/services/src/platform/administrator-provisioning-service.ts`
   - Update `ensureTenantConfiguration()` to detect dental specialty
   - Update `createAdministrator()` to use dental context

2. `packages/services/src/infrastructure/database-isolation-service.ts`
   - Add dental case to schema selection

3. `packages/services/src/platform/tenant-service.ts`
   - Add dental case to configuration seeding

### Phase 3: Testing (2-3 hours)

**Test Scenarios:**

1. Create dental tenant from super-admin wizard
2. Verify TenantConfig is created in dental database
3. Verify Administrator User is created in dental database
4. Verify AuthIdentity is created in management database
5. Verify welcome email is sent
6. Verify activation link works
7. Verify administrator can log in to dental portal
8. Verify tenant isolation (dental data separate from hospital/diagnostic)

---

## After Schema Fix

Once the schema is fixed and tested, we can proceed with:

### 1. Dental Portal Foundation

**Create dental app:**

```bash
apps/dental/
├── app/
│   ├── api/v1/
│   ├── dashboard/
│   ├── login/
│   └── layout.tsx
├── components/
├── lib/
└── package.json
```

**Setup authentication:**

- Use `@healthai/proxy` for centralized auth
- Configure middleware for dental portal
- Test login flow

### 2. Dental Services Layer

**Create dental services:**

```bash
packages/services/src/dental/
├── patient/
│   ├── dental-patient.service.ts
│   ├── dental-patient.types.ts
│   └── dental-patient.validation.ts
├── appointment/
├── treatment/
└── tooth-chart/
```

**Extend core services:**

- Inherit from `PatientService`, `AppointmentService`
- Add dental-specific logic
- Maintain isolation from hospital/diagnostic

### 3. First Feature: Patient List

**Implement using contract-first approach:**

1. Define API contract (OpenAPI spec)
2. Create service layer
3. Create API route
4. Create UI component
5. Test end-to-end
6. Capture learnings

---

## Timeline Estimate

### If Approved Today

**Week 1:**

- Day 1-2: Schema updates and testing (Phase 1)
- Day 3: Service layer updates (Phase 2)
- Day 4-5: End-to-end testing (Phase 3)

**Week 2:**

- Day 1-2: Dental portal foundation
- Day 3-4: Dental services layer
- Day 5: First feature (Patient List)

**Week 3:**

- Continue feature development
- Iterate based on learnings

### If Not Approved

Development is **blocked** until schema issue is resolved.

---

## Risk Assessment

### High Risk (If Not Fixed)

- ❌ Cannot create dental tenants
- ❌ Cannot authenticate users
- ❌ Cannot start development
- ❌ Project timeline at risk

### Low Risk (If Fixed)

- ✅ Schema changes are straightforward
- ✅ Pattern proven with diagnostic schema
- ✅ Service layer changes are minimal
- ✅ Testing is comprehensive

---

## Success Criteria

### Schema Fix Complete When:

- [ ] Dental schema compiles without errors
- [ ] Prisma client generates successfully
- [ ] User model exists in dental schema
- [ ] UserSession model exists in dental schema
- [ ] TenantConfig model exists (not TenantConfiguration)
- [ ] All relations are valid
- [ ] Can create dental tenant from super-admin wizard
- [ ] Administrator can log in to dental portal
- [ ] Tenant isolation is verified

### Development Unblocked When:

- [ ] Schema fix is complete
- [ ] Service layer is updated
- [ ] End-to-end testing passes
- [ ] Dental portal foundation is created
- [ ] First feature is delivered

---

## Questions for User

1. **Approval:** Do you approve adding User model to dental schema?
2. **Timing:** When can we start implementation?
3. **Roles:** Are the proposed dental staff roles correct?
   - admin, dentist, hygienist, receptionist, dental_assistant
4. **Priority:** Should we fix schema immediately or defer?
5. **Testing:** Do you want to review schema changes before migration?

---

## Resources

**Documentation:**

- `.kiro/context/schema-review-summary.md` - Executive summary
- `.kiro/context/dental-schema-authentication-analysis.md` - Technical analysis
- `.kiro/context/current-phase.md` - Current status
- `.kiro/steering/dental-isolation.md` - Isolation strategy
- `.kiro/steering/conventions.md` - Coding standards

**Reference Schemas:**

- `packages/database/prisma/diagnostic/schema.prisma` - Working example
- `packages/database/prisma/dental/schema.prisma` - Needs update

**Service Layer:**

- `packages/services/src/platform/administrator-provisioning-service.ts` - Needs update
- `packages/services/src/infrastructure/database-isolation-service.ts` - Needs update

---

## Contact

If you have questions or need clarification:

1. Read the summary document first
2. Read the detailed analysis if needed
3. Ask specific questions about implementation

---

**Status:** AWAITING USER APPROVAL TO PROCEED
