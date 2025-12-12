# Quick Test Reference Card

## 🚀 Quick Start

```bash
# Run automated test (recommended first)
cd tenant-portal
npx tsx scripts/test-e2e-login-flow.ts
```

## 📋 Manual Testing Checklist

### Scenario 1: Shared Database

```bash
# 1. In Super Admin Portal (http://localhost:3000)
#    - Create tenant with "Shared Database" deployment
#    - Create administrator (e.g., admin@shared.com / Admin@123)
#    - Note the Tenant ID

# 2. In tenant-portal/.env
TENANT_ID="your-tenant-id-here"

# 3. Start Tenant Portal
npm run dev

# 4. Login at http://localhost:3001
#    Email: admin@shared.com
#    Password: Admin@123
```

**Expected:** ✅ Login works, dashboard loads, deployment model = "shared"

### Scenario 2: Isolated Database

```bash
# 1. In Super Admin Portal (http://localhost:3000)
#    - Create tenant with "Isolated Database" deployment
#    - Create administrator (e.g., admin@isolated.com / Admin@123)
#    - Note the Tenant ID

# 2. In tenant-portal/.env
TENANT_ID="your-tenant-id-here"

# 3. Start Tenant Portal
npm run dev

# 4. Login at http://localhost:3001
#    Email: admin@isolated.com
#    Password: Admin@123
```

**Expected:** ✅ Login works, dashboard loads, deployment model = "isolated"

## 🔍 Verification Commands

```bash
# Check database connection
npx tsx scripts/test-db-connection.ts

# Check TenantConfig
npx tsx scripts/test-tenant-config-service.ts

# Check authentication
npx tsx scripts/test-auth.ts

# Full E2E test
npx tsx scripts/test-e2e-login-flow.ts
```

## 🐛 Quick Troubleshooting

| Issue | Solution |
|-------|----------|
| "TENANT_ID not set" | Add `TENANT_ID="xxx"` to `.env` |
| "Tenant config not found" | Create TenantConfig (see guide) |
| "User not found" | Verify admin created in Super Admin Portal |
| "Database connection failed" | Check PostgreSQL is running |
| "Patient should use Patient Portal" | User has role 'patient', create admin user |

## 📚 Documentation

- **Full Manual Guide:** `MANUAL_LOGIN_TESTING_GUIDE.md`
- **Implementation Details:** `E2E_LOGIN_FLOW_IMPLEMENTATION.md`
- **TenantConfig Service:** `TASK_5_4_TENANT_CONFIG_IMPLEMENTATION.md`

## ✅ Success Criteria

- [ ] Automated test passes
- [ ] Can login with shared database tenant
- [ ] Can login with isolated database tenant
- [ ] Dashboard loads after login
- [ ] User info displays correctly
- [ ] No console errors

## 🎯 What's Working

✅ TenantConfig service
✅ DatabaseConnectionManager
✅ Dynamic database routing
✅ Authentication with both deployment models
✅ Data isolation
✅ Login flow end-to-end

## 🚦 Next Steps

Once both scenarios work:
1. ✅ Proceed with Task 5.5 (Super Admin API client)
2. ✅ Proceed with Task 5.6 (License validation)
3. ✅ Proceed with Task 5.7 (Integration configuration)

---

**Need Help?** Check `MANUAL_LOGIN_TESTING_GUIDE.md` for detailed instructions.
