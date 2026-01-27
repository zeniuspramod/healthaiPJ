# HealthAI Platform - QA Deployment Guide

## Overview

This guide covers deploying the complete HealthAI platform for QA testing using Docker Compose.

## Services Included

| Service            | Port | Description                    |
| ------------------ | ---- | ------------------------------ |
| Super Admin Portal | 3000 | Platform administration        |
| Tenant Portal      | 3001 | Healthcare facility management |
| Patient Portal     | 3002 | Patient-facing application     |
| Diagnostic Center  | 3003 | Lab and diagnostic services    |
| Auth Gateway       | 3004 | Authentication service         |
| PostgreSQL         | 5432 | Database                       |
| Redis              | 6379 | Cache and sessions             |

## Quick Start

### Prerequisites

- Docker Desktop installed and running
- At least 8GB RAM available for Docker
- Ports 3000-3004, 5432, 6379 available

### Windows

```powershell
# Start QA environment
.\scripts\qa-deploy.ps1 up

# View logs
.\scripts\qa-deploy.ps1 logs

# Stop environment
.\scripts\qa-deploy.ps1 down
```

### Linux/Mac

```bash
# Make script executable
chmod +x scripts/qa-deploy.sh

# Start QA environment
./scripts/qa-deploy.sh up

# View logs
./scripts/qa-deploy.sh logs

# Stop environment
./scripts/qa-deploy.sh down
```

## Test Credentials

### Super Admin Portal (http://localhost:3000)

- Email: `superadmin@healthai.com`
- Password: `Admin@123`

### Tenant Portal (http://localhost:3001)

- Admin: `admin@qa-diagnostic.test` / `Test@123`
- Staff: `staff@qa-diagnostic.test` / `Test@123`
- Lab Tech: `lab@qa-diagnostic.test` / `Test@123`
- Doctor: `doctor@qa-hospital.test` / `Test@123`

### Patient Portal (http://localhost:3002)

- Email: `patient@qa-test.com`
- Password: `Test@123`

## Configuration

### Environment Variables

Copy `.env.qa.example` to `.env.qa` and customize:

```bash
cp .env.qa.example .env.qa
```

Key variables:

- `POSTGRES_PASSWORD` - Database password
- `SESSION_SECRET` - Session encryption key
- `NEXTAUTH_SECRET` - NextAuth.js secret
- `DATABASE_ENCRYPTION_KEY` - Data encryption key

### Test Tenants

The QA seed creates three test tenants:

1. **QA Diagnostic Center** (`qa-diagnostic-center`)
   - Type: Diagnostic Center
   - Modules: Laboratory, Billing, Appointments

2. **QA General Hospital** (`qa-hospital`)
   - Type: Hospital
   - Modules: Full hospital suite

3. **QA Family Clinic** (`qa-clinic`)
   - Type: Clinic
   - Modules: Outpatient, Telehealth

## Commands Reference

| Command   | Description                    |
| --------- | ------------------------------ |
| `up`      | Start all services             |
| `down`    | Stop all services              |
| `build`   | Build all Docker images        |
| `rebuild` | Rebuild and restart (no cache) |
| `logs`    | Stream logs from all services  |
| `seed`    | Run database seeding           |
| `status`  | Show service status            |
| `clean`   | Remove containers and volumes  |

## Troubleshooting

### Services not starting

1. Check Docker is running:

   ```bash
   docker info
   ```

2. Check port availability:

   ```bash
   netstat -an | findstr "3000 3001 3002 3003 3004"
   ```

3. View service logs:
   ```bash
   docker-compose -f docker-compose.qa.yml logs [service-name]
   ```

### Database connection issues

1. Wait for PostgreSQL health check to pass
2. Check database logs:
   ```bash
   docker-compose -f docker-compose.qa.yml logs postgres
   ```

### Build failures

1. Clear Docker cache:

   ```bash
   docker system prune -a
   ```

2. Rebuild without cache:
   ```bash
   docker-compose -f docker-compose.qa.yml build --no-cache
   ```

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Network                            │
│                  (healthai-qa-network)                       │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐       │
│  │ Super Admin  │  │   Tenant     │  │   Patient    │       │
│  │   :3000      │  │   :3001      │  │   :3002      │       │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘       │
│         │                 │                 │                │
│  ┌──────┴─────────────────┴─────────────────┴───────┐       │
│  │              Auth Gateway :3004                   │       │
│  └──────────────────────┬────────────────────────────┘       │
│                         │                                    │
│  ┌──────────────┐  ┌────┴─────┐  ┌──────────────┐           │
│  │  Diagnostic  │  │ PostgreSQL│  │    Redis     │           │
│  │   :3003      │  │  :5432    │  │   :6379      │           │
│  └──────────────┘  └──────────┘  └──────────────┘           │
└─────────────────────────────────────────────────────────────┘
```

## Health Checks

All services include health check endpoints:

- Super Admin: `http://localhost:3000/api/health`
- Tenant: `http://localhost:3001/api/health`
- Patient: `http://localhost:3002/api/health`
- Diagnostic: `http://localhost:3003/api/health`
- Auth Gateway: `http://localhost:3004/api/health`

## Data Persistence

QA data is stored in Docker volumes:

- `postgres_qa_data` - Database files
- `redis_qa_data` - Redis persistence

To reset all data:

```bash
.\scripts\qa-deploy.ps1 clean
.\scripts\qa-deploy.ps1 up
```
