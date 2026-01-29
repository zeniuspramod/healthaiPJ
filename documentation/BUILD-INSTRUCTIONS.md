# HealthAI Portal - Docker Build Instructions

## ✅ DEPLOYMENT SUCCESSFUL!

The HealthAI Portal Docker deployment is now working! Use Docker Compose from the root directory.

### Quick Deploy

```powershell
# From root directory
.\deploy-healthai-auto.ps1
```

Or manually:

```powershell
docker-compose -f docker-compose.qa.yml up -d postgres redis healthai
```

### Access Points

- **Login**: http://localhost:3004/login
- **Health Check**: http://localhost:3004/api/health

### View Logs

```powershell
docker logs -f healthai-healthai-qa
```

---

## ⚠️ Important: Monorepo Build Requirement

The HealthAI Portal is part of a monorepo and depends on shared packages:

- `@healthai/database`
- `@healthai/services`
- `@healthai/ui`

**You MUST build from the ROOT directory of the monorepo**, not from the `apps/healthai` directory.

## ✅ Correct Way to Build

### Option 1: Use the Root Deployment Script (Recommended)

**From the ROOT directory:**

```powershell
# Windows
.\docker\deploy-healthai.ps1

# Linux/Mac
./docker/deploy-healthai.sh
```

### Option 2: Use Docker Compose (Full Stack)

**From the ROOT directory:**

```bash
docker-compose -f docker-compose.qa.yml up -d healthai
```

### Option 3: Manual Build from Root

**From the ROOT directory:**

```bash
# Build
docker build -f docker/Dockerfile.healthai -t healthai-healthai:latest .

# Run
docker run -d \
  --name healthai-healthai \
  -p 3004:3004 \
  -e MANAGEMENT_DATABASE_URL="your_db_url" \
  -e SESSION_SECRET="your_secret" \
  -e NEXTAUTH_SECRET="your_secret" \
  -e JWT_SECRET="your_secret" \
  --add-host=host.docker.internal:host-gateway \
  healthai-healthai:latest
```

### Option 4: Helper Script from HealthAI Directory

If you're in the `apps/healthai` directory, use this helper script that will build from root:

```powershell
# This script will navigate to root and build
.\docker-build-from-root.ps1
```

## ❌ Why Building from apps/healthai Fails

When you try to build from `apps/healthai`:

```bash
cd apps/healthai
docker build -t healthai .
```

**This fails because:**

1. The workspace packages (`@healthai/*`) are not available
2. The `.next` directory may contain dev files causing tar errors
3. The monorepo structure is not preserved

## 🔧 Development Workflow

### For Local Development (No Docker)

```bash
# From ROOT directory
npm install
npm run dev

# HealthAI portal will run on http://localhost:3004
```

### For Docker Development

```bash
# From ROOT directory
.\docker\deploy-healthai.ps1  # Windows
./docker/deploy-healthai.sh   # Linux/Mac
```

## 📋 Quick Reference

| Task           | Command                                                                     | Run From |
| -------------- | --------------------------------------------------------------------------- | -------- |
| Local Dev      | `npm run dev`                                                               | ROOT     |
| Docker Build   | `docker build -f docker/Dockerfile.healthai -t healthai-healthai .` | ROOT     |
| Docker Deploy  | `.\docker\deploy-healthai.ps1`                                          | ROOT     |
| Docker Compose | `docker-compose -f docker-compose.qa.yml up -d healthai`                | ROOT     |
| View Logs      | `docker logs -f healthai-healthai`                                      | Anywhere |
| Stop Container | `docker stop healthai-healthai`                                         | Anywhere |

## 🐛 Troubleshooting

### Error: "failed to checksum file .next/dev/node_modules"

**Cause:** Trying to build from `apps/healthai` directory

**Solution:** Build from ROOT directory instead

```bash
# Navigate to root
cd ../..

# Then build
.\docker\deploy-healthai.ps1
```

### Error: "Cannot find module '@healthai/database'"

**Cause:** Workspace packages not available

**Solution:** Build from ROOT directory where all packages are available

### Error: "turbo.json not found"

**Cause:** Not in the root directory

**Solution:**

```bash
# Find the root directory
cd ../..  # or however many levels up

# Verify you're in root
ls turbo.json  # Should exist
```

## 📁 Directory Structure

```
healthai-platform/              ← BUILD FROM HERE
├── docker/
│   ├── Dockerfile.healthai ← Uses this Dockerfile
│   └── deploy-healthai.ps1 ← Run this script
├── apps/
│   └── healthai/           ← Don't build from here
│       ├── app/
│       ├── components/
│       └── package.json
├── packages/
│   ├── database/               ← Required dependency
│   ├── services/               ← Required dependency
│   └── ui/                     ← Required dependency
├── turbo.json                  ← Monorepo config
└── package.json                ← Root package.json
```

## 🎯 Summary

**DO:**

- ✅ Build from ROOT directory
- ✅ Use `docker/Dockerfile.healthai`
- ✅ Use deployment scripts from `docker/` folder
- ✅ Use Docker Compose for full stack

**DON'T:**

- ❌ Build from `apps/healthai` directory
- ❌ Use `apps/healthai/Dockerfile` directly
- ❌ Try to build without workspace packages

## 🚀 Quick Start (TL;DR)

```bash
# 1. Go to ROOT directory
cd /path/to/healthai-platform

# 2. Run deployment script
.\docker\deploy-healthai.ps1  # Windows
./docker/deploy-healthai.sh   # Linux/Mac

# 3. Verify
docker logs -f healthai-healthai
curl http://localhost:3004/api/health
```

That's it! 🎉
