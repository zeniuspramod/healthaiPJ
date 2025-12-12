# Tenant Portal Code Review (Deep Dive)

## Overview
The Tenant Portal is the core operational system. This review focuses on the architecture, multi-tenancy implementation, and security.

## Architecture & Scalability
- **Hybrid Multi-Tenancy**: The implementation of `DatabaseConnectionManager` (`lib/services/database-connection-manager.ts`) is robust. It correctly handles the complexity of switching between a shared database and isolated tenant databases.
    - **Pros**: Connection caching prevents leaks; Lazy loading ensures performance.
    - **Cons**: Complexity in local development (need to mock multiple DBs or config).
- **Subdomain Routing**: Efficiently handled in `middleware.ts`. The logic correctly validates the session's tenant against the requested subdomain, preventing "tenant hopping".

## Security Deep Dive
- **Isolation**:
    - **Shared DB**: Relies entirely on application logic (adding `where: { tenantId }`). This is a **HIGH RISK** area. A single missed filter exposes data.
    - **Isolated DB**: Secure by design (physical separation).
- **Authentication**:
    - NextAuth.js custom provider correctly enriches the session.
    - Good practice: Blocking "Patient" role users from the Tenant Portal.
    - **Warning**: The `auth.ts` file instantiates a `PrismaClient` inside the `authorize` callback. While `DatabaseConnectionManager` handles caching, ensure `auth.ts` imports the manager instead of creating raw clients to avoid pool exhaustion during high login throughput.

## Code Quality
- **clean-code**: The abstraction of `getDbClient()` in `lib/db-client.ts` is excellent. It hides the complexity of the connection manager from the feature developer.
- **Adherence**: A scan of the codebase shows proper usage of `getDbClient()`, avoiding legacy `import { db } ...` patterns.

## Recommendations
1.  **Implement RLS**: To secure the Shared Database model, enabling Row Level Security (RLS) in Postgres is highly recommended. This ensures that even if a developer forgets a `where` clause, the database prevents unauthorized access.
2.  **Auth Optimization**: Refactor `tenant-portal/auth.ts` to explicitly use `DatabaseConnectionManager` for fetching the user during login, ensuring the connection pool is respected.
3.  **Automated Testing**: Add integration tests that specifically try to access Tenant A's data while logged in as Tenant B to verify isolation controls.
