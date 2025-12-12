# Super Admin Portal - File Copy Guide

**Instructions**: Copy these files from the monolith to the super-admin-portal. I'll fix all errors afterward.

---

## 📁 PAGES TO COPY (13 pages)

### Copy from `app/super-admin/` to `super-admin-portal/app/`

```bash
# Analytics Pages
app/super-admin/analytics/page.tsx                                    → super-admin-portal/app/analytics/page.tsx
app/super-admin/analytics/loading.tsx                                 → super-admin-portal/app/analytics/loading.tsx

# Integration Analytics Pages
app/super-admin/integration-analytics/page.tsx                        → super-admin-portal/app/integration-analytics/page.tsx
app/super-admin/integration-analytics/templates/page.tsx              → super-admin-portal/app/integration-analytics/templates/page.tsx
app/super-admin/integration-analytics/usage/page.tsx                  → super-admin-portal/app/integration-analytics/usage/page.tsx
app/super-admin/integration-analytics/audit-logs/page.tsx             → super-admin-portal/app/integration-analytics/audit-logs/page.tsx

# Specialty Management
app/super-admin/specialties/page.tsx                                  → super-admin-portal/app/specialties/page.tsx

# Integration Templates
app/super-admin/integration-templates/page.tsx                        → super-admin-portal/app/integration-templates/page.tsx
app/super-admin/integration-templates/new/page.tsx                    → super-admin-portal/app/integration-templates/new/page.tsx
app/super-admin/integration-templates/[id]/page.tsx                   → super-admin-portal/app/integration-templates/[id]/page.tsx

# Integration Assignments
app/super-admin/integration-assignments/page.tsx                      → super-admin-portal/app/integration-assignments/page.tsx
app/super-admin/integration-assignments/[id]/page.tsx                 → super-admin-portal/app/integration-assignments/[id]/page.tsx

# Tenant Management
app/super-admin/tenants/[id]/page.tsx                                 → super-admin-portal/app/tenants/[id]/page.tsx

# Tenant Hierarchy
app/super-admin/tenant-hierarchy/page.tsx                             → super-admin-portal/app/tenant-hierarchy/page.tsx

# Database Statistics
app/super-admin/database-statistics/page.tsx                          → super-admin-portal/app/database-statistics/page.tsx
```

---

## 🧩 COMPONENTS TO COPY (32 components)

### Copy from `components/super-admin/` to `super-admin-portal/components/super-admin/`

```bash
# Dialog Components (20 files)
components/super-admin/assign-integration-dialog.tsx                  → super-admin-portal/components/super-admin/assign-integration-dialog.tsx
components/super-admin/assign-license-dialog.tsx                      → super-admin-portal/components/super-admin/assign-license-dialog.tsx
components/super-admin/assign-specialty-dialog.tsx                    → super-admin-portal/components/super-admin/assign-specialty-dialog.tsx
components/super-admin/bulk-assign-integration-dialog.tsx             → super-admin-portal/components/super-admin/bulk-assign-integration-dialog.tsx
components/super-admin/bulk-assign-license-dialog.tsx                 → super-admin-portal/components/super-admin/bulk-assign-license-dialog.tsx
components/super-admin/change-parent-tenant-dialog.tsx                → super-admin-portal/components/super-admin/change-parent-tenant-dialog.tsx
components/super-admin/create-license-type-dialog.tsx                 → super-admin-portal/components/super-admin/create-license-type-dialog.tsx
components/super-admin/create-specialty-dialog.tsx                    → super-admin-portal/components/super-admin/create-specialty-dialog.tsx
components/super-admin/create-subscription-dialog.tsx                 → super-admin-portal/components/super-admin/create-subscription-dialog.tsx
components/super-admin/create-tenant-admin-dialog.tsx                 → super-admin-portal/components/super-admin/create-tenant-admin-dialog.tsx
components/super-admin/create-tenant-wizard-dialog.tsx                → super-admin-portal/components/super-admin/create-tenant-wizard-dialog.tsx
components/super-admin/database-migration-dialog.tsx                  → super-admin-portal/components/super-admin/database-migration-dialog.tsx
components/super-admin/edit-specialty-dialog.tsx                      → super-admin-portal/components/super-admin/edit-specialty-dialog.tsx
components/super-admin/integration-template-form-dialog.tsx           → super-admin-portal/components/super-admin/integration-template-form-dialog.tsx
components/super-admin/modify-subscription-dialog.tsx                 → super-admin-portal/components/super-admin/modify-subscription-dialog.tsx
components/super-admin/renew-subscription-dialog.tsx                  → super-admin-portal/components/super-admin/renew-subscription-dialog.tsx
components/super-admin/revoke-assignment-dialog.tsx                   → super-admin-portal/components/super-admin/revoke-assignment-dialog.tsx
components/super-admin/template-deprecation-dialog.tsx                → super-admin-portal/components/super-admin/template-deprecation-dialog.tsx
components/super-admin/tenant-onboarding-wizard.tsx                   → super-admin-portal/components/super-admin/tenant-onboarding-wizard.tsx
components/super-admin/unassign-license-dialog.tsx                    → super-admin-portal/components/super-admin/unassign-license-dialog.tsx

# Display Components (12 files)
components/super-admin/database-status-card.tsx                       → super-admin-portal/components/super-admin/database-status-card.tsx
components/super-admin/license-usage-chart.tsx                        → super-admin-portal/components/super-admin/license-usage-chart.tsx
components/super-admin/tenant-administrators-list.tsx                 → super-admin-portal/components/super-admin/tenant-administrators-list.tsx
components/super-admin/tenant-config-editor.tsx                       → super-admin-portal/components/super-admin/tenant-config-editor.tsx
components/super-admin/tenant-details-tabs.tsx                        → super-admin-portal/components/super-admin/tenant-details-tabs.tsx
components/super-admin/tenant-hierarchy-detail-panel.tsx              → super-admin-portal/components/super-admin/tenant-hierarchy-detail-panel.tsx
components/super-admin/tenant-hierarchy-filters.tsx                   → super-admin-portal/components/super-admin/tenant-hierarchy-filters.tsx
components/super-admin/tenant-hierarchy-tree.tsx                      → super-admin-portal/components/super-admin/tenant-hierarchy-tree.tsx
components/super-admin/tenant-license-info.tsx                        → super-admin-portal/components/super-admin/tenant-license-info.tsx
components/super-admin/tenant-specialties-info.tsx                    → super-admin-portal/components/super-admin/tenant-specialties-info.tsx
components/super-admin/tenant-status-manager.tsx                      → super-admin-portal/components/super-admin/tenant-status-manager.tsx
components/super-admin/tenant-subscription-info.tsx                   → super-admin-portal/components/super-admin/tenant-subscription-info.tsx

# Directories (copy entire folders)
components/super-admin/tabs/                                          → super-admin-portal/components/super-admin/tabs/
components/super-admin/wizard-steps/                                  → super-admin-portal/components/super-admin/wizard-steps/
```

---

## ⚙️ SERVICES TO COPY (10 services)

### Copy from `lib/services/` to `super-admin-portal/lib/services/`

```bash
# Core Services
lib/services/subscription-service.ts                                  → super-admin-portal/lib/services/subscription-service.ts
lib/services/license-service.ts                                       → super-admin-portal/lib/services/license-service.ts
lib/services/tenant-service.ts                                        → super-admin-portal/lib/services/tenant-service.ts

# Integration Services
lib/services/integration-assignment-service.ts                        → super-admin-portal/lib/services/integration-assignment-service.ts
lib/services/integration-configuration-service.ts                     → super-admin-portal/lib/services/integration-configuration-service.ts
lib/services/integration-inheritance-service.ts                       → super-admin-portal/lib/services/integration-inheritance-service.ts

# Hierarchy & Analytics
lib/services/tenant-hierarchy-service.ts                              → super-admin-portal/lib/services/tenant-hierarchy-service.ts
lib/services/analytics-service.ts                                     → super-admin-portal/lib/services/analytics-service.ts
lib/services/database-isolation-service.ts                            → super-admin-portal/lib/services/database-isolation-service.ts

# Notification & Provisioning
lib/services/tenant-notification-service.ts                           → super-admin-portal/lib/services/tenant-notification-service.ts
lib/services/user-provisioning-service.ts                             → super-admin-portal/lib/services/user-provisioning-service.ts
```

---

## 🔌 API ROUTES TO COPY (Optional - can be created fresh)

### If you want to copy existing API routes:

```bash
# Tenant APIs (if they exist in monolith)
app/api/super-admin/tenants/[id]/route.ts                             → super-admin-portal/app/api/tenants/[id]/route.ts
app/api/super-admin/tenants/[id]/suspend/route.ts                    → super-admin-portal/app/api/tenants/[id]/suspend/route.ts
app/api/super-admin/tenants/[id]/activate/route.ts                   → super-admin-portal/app/api/tenants/[id]/activate/route.ts

# License APIs
app/api/super-admin/licenses/[id]/route.ts                            → super-admin-portal/app/api/licenses/[id]/route.ts
app/api/super-admin/licenses/assign/route.ts                          → super-admin-portal/app/api/licenses/assign/route.ts

# Subscription APIs
app/api/super-admin/subscriptions/[id]/route.ts                       → super-admin-portal/app/api/subscriptions/[id]/route.ts

# Integration APIs
app/api/super-admin/integration-templates/route.ts                    → super-admin-portal/app/api/integration-templates/route.ts
app/api/super-admin/integration-templates/[id]/route.ts               → super-admin-portal/app/api/integration-templates/[id]/route.ts
app/api/super-admin/integration-assignments/route.ts                  → super-admin-portal/app/api/integration-assignments/route.ts

# Specialty APIs
app/api/super-admin/specialties/route.ts                              → super-admin-portal/app/api/specialties/route.ts
app/api/super-admin/specialties/[id]/route.ts                         → super-admin-portal/app/api/specialties/[id]/route.ts

# Analytics APIs
app/api/super-admin/analytics/route.ts                                → super-admin-portal/app/api/analytics/route.ts

# Hierarchy APIs
app/api/super-admin/tenant-hierarchy/route.ts                         → super-admin-portal/app/api/tenant-hierarchy/route.ts
```

---

## 📋 QUICK COPY CHECKLIST

### Priority 1: Critical Features
- [ ] `app/super-admin/tenants/[id]/page.tsx` → Tenant details page
- [ ] `components/super-admin/tenant-details-tabs.tsx`
- [ ] `components/super-admin/tenant-status-manager.tsx`
- [ ] `components/super-admin/tenant-license-info.tsx`
- [ ] `components/super-admin/tenant-subscription-info.tsx`
- [ ] `components/super-admin/create-subscription-dialog.tsx`
- [ ] `components/super-admin/modify-subscription-dialog.tsx`
- [ ] `components/super-admin/assign-license-dialog.tsx`
- [ ] `lib/services/subscription-service.ts`

### Priority 2: Integration Management
- [ ] `app/super-admin/integration-templates/` (all 3 pages)
- [ ] `app/super-admin/integration-assignments/` (both pages)
- [ ] `components/super-admin/integration-template-form-dialog.tsx`
- [ ] `components/super-admin/assign-integration-dialog.tsx`
- [ ] `components/super-admin/bulk-assign-integration-dialog.tsx`
- [ ] `lib/services/integration-assignment-service.ts`
- [ ] `lib/services/integration-inheritance-service.ts`

### Priority 3: Specialty & Analytics
- [ ] `app/super-admin/specialties/page.tsx`
- [ ] `app/super-admin/analytics/` (all pages)
- [ ] `components/super-admin/create-specialty-dialog.tsx`
- [ ] `components/super-admin/license-usage-chart.tsx`
- [ ] `lib/services/analytics-service.ts`

### Priority 4: Hierarchy & Advanced
- [ ] `app/super-admin/tenant-hierarchy/page.tsx`
- [ ] `components/super-admin/tenant-hierarchy-tree.tsx`
- [ ] `components/super-admin/tenant-hierarchy-filters.tsx`
- [ ] `lib/services/tenant-hierarchy-service.ts`
- [ ] All remaining dialog components

---

## 🚀 COPY COMMANDS (PowerShell)

### For Windows PowerShell:

```powershell
# Create directories first
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/analytics"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/integration-analytics/templates"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/integration-analytics/usage"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/integration-analytics/audit-logs"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/specialties"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/integration-templates/new"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/integration-templates/[id]"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/integration-assignments/[id]"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/tenants/[id]"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/tenant-hierarchy"
New-Item -ItemType Directory -Force -Path "super-admin-portal/app/database-statistics"
New-Item -ItemType Directory -Force -Path "super-admin-portal/components/super-admin"

# Copy all pages
Copy-Item "app/super-admin/analytics/*" -Destination "super-admin-portal/app/analytics/" -Recurse -Force
Copy-Item "app/super-admin/integration-analytics/*" -Destination "super-admin-portal/app/integration-analytics/" -Recurse -Force
Copy-Item "app/super-admin/specialties/*" -Destination "super-admin-portal/app/specialties/" -Recurse -Force
Copy-Item "app/super-admin/integration-templates/*" -Destination "super-admin-portal/app/integration-templates/" -Recurse -Force
Copy-Item "app/super-admin/integration-assignments/*" -Destination "super-admin-portal/app/integration-assignments/" -Recurse -Force
Copy-Item "app/super-admin/tenants/[id]/*" -Destination "super-admin-portal/app/tenants/[id]/" -Recurse -Force
Copy-Item "app/super-admin/tenant-hierarchy/*" -Destination "super-admin-portal/app/tenant-hierarchy/" -Recurse -Force
Copy-Item "app/super-admin/database-statistics/*" -Destination "super-admin-portal/app/database-statistics/" -Recurse -Force

# Copy all components
Copy-Item "components/super-admin/*.tsx" -Destination "super-admin-portal/components/super-admin/" -Force
Copy-Item "components/super-admin/tabs" -Destination "super-admin-portal/components/super-admin/tabs" -Recurse -Force
Copy-Item "components/super-admin/wizard-steps" -Destination "super-admin-portal/components/super-admin/wizard-steps" -Recurse -Force

# Copy services
Copy-Item "lib/services/subscription-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/license-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/tenant-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/integration-assignment-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/integration-configuration-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/integration-inheritance-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/tenant-hierarchy-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/analytics-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/database-isolation-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/tenant-notification-service.ts" -Destination "super-admin-portal/lib/services/" -Force
Copy-Item "lib/services/user-provisioning-service.ts" -Destination "super-admin-portal/lib/services/" -Force
```

---

## ✅ AFTER COPYING

Once you've copied all files, let me know and I'll:

1. **Fix all import statements** - Update to use `@healthai/shared`
2. **Fix database calls** - Update Prisma client references
3. **Add audit logging** - Integrate with AuditService
4. **Fix authentication** - Update auth checks for super admin portal
5. **Fix routing** - Remove `/super-admin` prefix from paths
6. **Fix API calls** - Update API endpoint references
7. **Add error handling** - Comprehensive error handling
8. **Add loading states** - Loading indicators
9. **Test and debug** - Fix any remaining issues
10. **Build verification** - Ensure everything compiles

---

## 📊 SUMMARY

**Total Files to Copy**: ~60 files
- 15 pages
- 32 components
- 11 services
- 2 directories (tabs, wizard-steps)

**Estimated Copy Time**: 15-20 minutes  
**Estimated Fix Time**: 4-6 hours (I'll handle this)

---

## 🎯 RECOMMENDED APPROACH

### Option 1: Copy Everything at Once
```powershell
# Run all PowerShell commands above
# Then let me fix all errors
```

### Option 2: Copy in Phases (Recommended)
```powershell
# Phase 1: Critical (Tenant Details + Subscriptions)
# Copy tenant details page, subscription dialogs, subscription service
# Let me fix, test, then move to Phase 2

# Phase 2: Integration Management
# Copy integration pages and components
# Let me fix, test, then move to Phase 3

# Phase 3: Everything Else
# Copy remaining files
# Let me fix and finalize
```

**Choose your approach and let me know when you're ready!** 🚀
