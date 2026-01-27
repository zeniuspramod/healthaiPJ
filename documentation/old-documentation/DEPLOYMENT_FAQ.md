# HealthAI Platform - Deployment FAQ

## 🤔 Common Deployment Questions

### Q1: How are shared packages deployed?

**Answer**: Shared packages are **NOT deployed separately**. They are bundled into each portal during the build process.

**How it works:**

```
Build Process:
1. npm run build
2. Turbo builds shared packages first
3. Each portal bundles the shared code it uses
4. Result: Self-contained portal builds

Deployment:
- Deploy only the portal apps (apps/*)
- No need to deploy packages/ directory
- Shared code is embedded in each portal
```

**Example:**

```typescript
// In diagnostic-center
import { LabOrderService } from "@healthai/services";

// During build, this code is bundled INTO diagnostic-center
// In production, diagnostic-center has its own copy
```

**Important**: When you update a shared package, you MUST rebuild ALL portals that use it!

---

### Q2: Do end users need to use ports (3000, 3001, etc.)?

**Answer**: **NO!** End users will NEVER see or use ports when you configure domains properly.

#### Without Reverse Proxy (Development Only)

```
❌ Users see: http://localhost:3004
❌ Users see: http://localhost:3000
❌ Not suitable for production
```

#### With Reverse Proxy (Production)

```
✅ Users see: https://auth.yourdomain.com
✅ Users see: https://admin.yourdomain.com
✅ Users see: https://diagnostic.yourdomain.com
✅ Clean URLs, no ports visible
```

**How it works:**

```
User Request Flow:
1. User visits https://auth.yourdomain.com (port 443)
2. Nginx receives request
3. Nginx forwards to localhost:3004 (internal)
4. Application responds
5. Nginx returns response to user

User never knows about port 3004!
```

**Firewall Configuration:**

```bash
# Allow HTTPS (443) - users access this
sudo ufw allow 443/tcp

# Block application ports - users CANNOT access these
sudo ufw deny 3000:3004/tcp

# Result: Users can ONLY access via domains
```

---

### Q3: How do I automate future updates?

**Answer**: Use CI/CD pipelines. Here are 3 options:

#### Option 1: GitHub Actions (Recommended)

**Setup:**

1. Create `.github/workflows/deploy.yml`
2. Add server SSH key to GitHub Secrets
3. Push to main branch → auto-deploy

**What it does:**

- Runs tests
- Builds platform
- SSHs to server
- Pulls code
- Rebuilds
- Restarts services
- Runs health checks

**Result**: Push code → automatic deployment in 5-10 minutes

#### Option 2: Webhook Deployment

**Setup:**

1. Create webhook server on your server
2. Configure GitHub webhook
3. Push to main → triggers webhook → deploys

**Simpler than CI/CD, but less features**

#### Option 3: Manual Script

**Create `deploy.sh`:**

```bash
#!/bin/bash
git pull
npm install
npm run db:generate
npm run build
pm2 restart all
```

**Run:**

```bash
./deploy.sh
```

**Pros**: Simple, full control
**Cons**: Manual, no automation

---

### Q4: What happens when I update a shared package?

**Answer**: You MUST rebuild ALL portals that use it.

**Example Scenario:**

```bash
# You update @healthai/services
cd packages/services
# Make changes to LabOrderService...

# Now you MUST rebuild ALL portals that use it:
npm run build --filter=diagnostic-center  # Uses LabOrderService
npm run build --filter=tenant-portal      # Uses LabOrderService
npm run build --filter=super-admin        # Uses LabOrderService

# If you don't rebuild, portals will use OLD version!
```

**Why?**

- Shared packages are bundled at build time
- Each portal has its own copy of shared code
- Updating source doesn't update built portals

**Best Practice:**

```bash
# Always rebuild entire platform after shared package changes
npm run build
```

---

### Q5: How do I deploy database changes?

**Answer**: Run migrations BEFORE deploying code.

**Safe Process:**

```bash
# 1. Backup database
pg_dump -U healthai healthai_super_admin > backup.sql

# 2. Run migration
cd packages/database
npm run migrate:deploy

# 3. Regenerate Prisma clients
npm run generate

# 4. Rebuild ALL portals (they use new DB schema)
cd ../..
npm run build

# 5. Deploy
pm2 restart all
```

**For Breaking Changes:**

Use multi-phase deployment:

1. **Phase 1**: Add new column (nullable)
2. **Deploy**: App uses old column
3. **Phase 2**: Migrate data
4. **Deploy**: App uses new column
5. **Phase 3**: Remove old column

---

### Q6: How do I achieve zero-downtime deployment?

**Answer**: Use PM2 cluster mode or blue-green deployment.

#### PM2 Cluster Mode

```javascript
// ecosystem.config.js
module.exports = {
  apps: [
    {
      name: "auth-gateway",
      instances: 2, // Run 2 instances
      exec_mode: "cluster",
    },
  ],
};
```

**Deploy:**

```bash
pm2 reload ecosystem.config.js
```

**What happens:**

1. PM2 starts new instances
2. Waits for them to be ready
3. Gracefully stops old instances
4. Zero downtime!

#### Blue-Green Deployment

```
Setup:
- Blue environment: /opt/healthai-blue/
- Green environment: /opt/healthai-green/
- Nginx points to active environment

Process:
1. Deploy to inactive (green)
2. Test green
3. Switch Nginx to green
4. Reload Nginx (no downtime)
```

---

### Q7: What if deployment fails?

**Answer**: Rollback immediately.

**Quick Rollback:**

```bash
# 1. Revert code
git reset --hard <previous-commit>

# 2. Rebuild
npm run build

# 3. Restart
pm2 restart all

# 4. Verify
curl http://localhost:3004/api/health
```

**Database Rollback:**

```bash
# Restore from backup
psql -U healthai healthai_super_admin < backup.sql
```

**Automated Rollback:**

Add to deploy script:

```bash
PREVIOUS_COMMIT=$(git rev-parse HEAD)

# Deploy...
if [ $? -ne 0 ]; then
  echo "Deployment failed, rolling back..."
  git reset --hard $PREVIOUS_COMMIT
  npm run build
  pm2 restart all
fi
```

---

### Q8: How do I monitor deployments?

**Answer**: Use health checks and logging.

**Health Checks:**

```bash
# After deployment
curl https://auth.yourdomain.com/api/health
curl https://admin.yourdomain.com/api/health
curl https://diagnostic.yourdomain.com/api/health
curl https://tenant.yourdomain.com/api/health
curl https://patient.yourdomain.com/api/health
```

**Deployment Logging:**

```bash
# Log each deployment
echo "$(date): Deployment successful" >> /var/log/healthai/deployments.log
```

**Monitoring Services:**

- UptimeRobot (free)
- DataDog (paid)
- New Relic (paid)
- Prometheus + Grafana (self-hosted)

---

### Q9: How often should I deploy?

**Answer**: Depends on your workflow.

**Recommended:**

- **Bug fixes**: Deploy immediately
- **Features**: Deploy weekly
- **Major changes**: Deploy monthly with testing

**Best Practices:**

- Deploy during low-traffic hours
- Have rollback plan ready
- Monitor for 24 hours after deployment
- Keep deployments small and frequent

---

### Q10: What's the deployment checklist?

**Answer**: Follow this checklist every time.

#### Pre-Deployment

- [ ] All tests passing
- [ ] Code reviewed
- [ ] Database backup created
- [ ] Rollback plan documented
- [ ] Team notified

#### During Deployment

- [ ] Run database migrations
- [ ] Deploy code
- [ ] Restart services
- [ ] Run health checks

#### Post-Deployment

- [ ] All portals accessible
- [ ] No errors in logs
- [ ] Performance normal
- [ ] Monitor for 24 hours

---

## 🚀 Quick Reference

### Deploy Entire Platform

```bash
git pull origin main
npm install
npm run db:generate
npm run build
pm2 restart all
```

### Deploy Single Portal

```bash
git pull origin main
npm install
npm run build --filter=diagnostic-center
pm2 restart diagnostic-center
```

### Deploy After Shared Package Update

```bash
git pull origin main
npm install
npm run db:generate
npm run build  # Rebuild ALL portals
pm2 restart all
```

### Deploy After Database Change

```bash
# 1. Backup
pg_dump -U healthai healthai_super_admin > backup.sql

# 2. Migrate
cd packages/database && npm run migrate:deploy && cd ../..

# 3. Regenerate clients
npm run db:generate

# 4. Rebuild ALL
npm run build

# 5. Deploy
pm2 restart all
```

---

## 📞 Need Help?

- **Deployment Guide**: See `DEPLOYMENT_GUIDE.md`
- **Quick Start**: See `QUICK_START_DEPLOYMENT.md`
- **Checklist**: See `DEPLOYMENT_CHECKLIST.md`
- **Platform Standards**: See `documentation/Platform_Standards.md`

---

**Last Updated**: January 2026
