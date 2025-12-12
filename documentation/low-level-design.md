# Low Level Design (LLD) - HealthAI

## 1. System Architecture

The HealthAI system is a sophisticated multi-tenant SaaS solution designed for high scalability and global reach. It employs a hybrid tenancy model allowing for both shared and isolated database deployments.

### 1.1 Components
- **Super Admin Portal**: Centralized management console for provisioning tenants, managing configurations, and monitoring system health.
- **Tenant Portal**: The primary operational interface for hospitals. Supports subdomain-based routing (e.g., `hospital-a.healthai.com`).
- **Patient Portal**: Client-facing app for patients to access records and telehealth.
- **Database Connection Manager**: A custom service layer responsible for managing dynamic database connections based on tenant configuration.

## 2. Multi-Tenancy & Scalability

### 2.1 Hybrid Deployment Model
The system supports two distinct deployment models, controlled by the `deploymentModel` field in the `Tenant` configuration:

1.  **Shared Database (Pool)**:
    - **Use Case**: Small to medium clinics, cost-effective.
    - **Architecture**: Multiple tenants share a single PostgreSQL instance.
    - **Isolation**: Application-level isolation. All queries MUST allow filtering by `tenantId`.
    - **Connection**: Managed via `DatabaseConnectionManager`, enabling connection reuse optimization.

2.  **Isolated Database (Silo)**:
    - **Use Case**: Large hospitals, strict compliance requirements (data residency), high performance needs.
    - **Architecture**: Dedicated PostgreSQL instance per tenant.
    - **Isolation**: Physical network/database level isolation.
    - **Connection**: `DatabaseConnectionManager` dynamically instantiates a unique `PrismaClient` for the tenant using encrypted credentials stored in the Super Admin database.

### 2.2 Database Connection Manager
Located at `lib/services/database-connection-manager.ts`, this singleton service is critical for scalability:
- **Caching**: Maintains a `Map<tenantId, PrismaClient>` to prevent connection exhaustion.
- **Lazy Loading**: Connections are established only upon request.
- **Lifecycle Management**: Handles graceful shutdown and pool limits.

## 3. Global Architecture & Routing

### 3.1 Subdomain Routing
- **Middleware**: `middleware.ts` intercepts all requests.
- **Resolution**:
    1.  Extracts subdomain from `Host` header.
    2.  Validates subdomain against `Tenant` registry (via cache/API).
    3.  Enforces that the authenticated user belongs to the subdomain's tenant.
- **Security**: Prevents cross-tenant access even if a user has a valid session for a different tenant.

### 3.2 Authentication Flow
1.  **Login**: Users sign in via NextAuth.js.
2.  **Context Resolution**: `auth.ts` fetches the `TenantConfig` based on the subdomain.
3.  **Session Enrichment**: The JWT session is populated with `tenantId`, `role`, and `subdomain`.
4.  **Guard Rails**:
    - If `deploymentModel` is 'shared', the system verifies `user.tenantId` matches the subdomain.
    - Patients are strictly blocked from logging into the Tenant Portal.

## 4. Security & Compliance

### 4.1 Data Isolation
- **Current State**: Application-level isolation for Shared DBs; Physical isolation for Isolated DBs.
- **Risk**: Shared DBs rely on developer discipline to include `where: { tenantId }` clauses.
- **Mitigation (Recommended)**: Implement Row Level Security (RLS) in PostgreSQL as a defense-in-depth measure.

### 4.2 Compliance (HIPAA/GDPR)
- **Audit Logging**: `AuditLog` and `TenantActivityLog` tables track administrative actions.
- **Encryption**: Sensitive database credentials for isolated tenants are encrypted at rest.
- **Data Residency**: Supported via the "Isolated" model (a tenant's DB can be hosted in a specific AWS/Azure region).

## 5. Recommended Refactoring
1.  **Monorepo**: Move to TurboRepo to share the complex `DatabaseConnectionManager` logic across portals.
2.  **RLS Adoption**: Migrate shared tables to use Postgres RLS policies based on `current_setting('app.current_tenant')`.
3.  **API Standardization**: Ensure all API routes use a middleware wrapper that automatically injects the correct DB client.

## 6. Future Roadmap: From Monorepo to Microservices

Moving to a **TurboRepo** monorepo is the perfect enabling step for a future microservices architecture. It allows you to split the application logically now, ensuring a smooth transition to physical separation later.

### 6.1 The Transition Strategy
1.  **Phase 1: Modular Monorepo (Current Goal)**
    - Apps (`super-admin`, `tenant`, `patient`) are separate deployable units.
    - Logic is shared via clean libraries (`packages/db`, `packages/auth`, `packages/billing`).
    - **Deployment**: Single build pipeline, but apps are deployed independently (e.g., Vercel/Docker).

2.  **Phase 2: Service Extraction (Future)**
    - Identify "hot" modules (e.g., `packages/billing` or `packages/ai-scheduler`).
    - Wrap the package in a thin API layer (e.g., strictly Express or Fastify).
    - **Deployment**: Deploy this new "app" as a standalone container/lambda.

### 6.2 Microservices Deployment
Because TurboRepo understands the dependency graph, you can deploy distinct parts of the repo as isolated services:
- **Core Services**: Deploy `super-admin` and `tenant-portal` as main monolithic services.
- **Microservices**:
    - **Notification Service**: Extract email/SMS logic into a standalone worker.
    - **AI Service**: Deploy the heavy AI scheduling logic as a Python/FastAPI microservice within the same repo (polyglossia) or as a separate Node.js service.
    - **Billing Service**: high-security payment webhooks handler.

### 6.3 Technical Enablers
- **Docker**: Each workspace in TurboRepo can have its own `Dockerfile`.
- **API Gateway**: As you split services, you will introduce an API Gateway (e.g., Kong, AWS API Gateway) to route `/api/billing/*` to the billing microservice and `/api/patients/*` to the main tenant portal.
