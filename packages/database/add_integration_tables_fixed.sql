-- Add Integration and IntegrationLog tables to diagnostic database
-- Using Prisma naming convention (camelCase for column names)

CREATE TABLE IF NOT EXISTS integrations (
    id TEXT PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT DEFAULT 'inactive',
    "isPrimary" BOOLEAN DEFAULT false,
    priority INTEGER DEFAULT 0,
    config JSONB NOT NULL,
    metadata JSONB,
    "healthStatus" TEXT,
    "lastHealthCheck" TIMESTAMP,
    "usageStats" JSONB,
    "assignmentId" TEXT,
    "isOverride" BOOLEAN DEFAULT false,
    "overridesIntegrationId" TEXT,
    "createdAt" TIMESTAMP DEFAULT NOW(),
    "updatedAt" TIMESTAMP DEFAULT NOW(),
    UNIQUE("tenantId", provider, name)
);

CREATE INDEX IF NOT EXISTS idx_integrations_tenant_category ON integrations("tenantId", category);
CREATE INDEX IF NOT EXISTS idx_integrations_tenant_primary ON integrations("tenantId", "isPrimary");
CREATE INDEX IF NOT EXISTS idx_integrations_assignment ON integrations("assignmentId");
CREATE INDEX IF NOT EXISTS idx_integrations_override ON integrations("isOverride");

CREATE TABLE IF NOT EXISTS integration_logs (
    id TEXT PRIMARY KEY,
    "tenantId" TEXT NOT NULL,
    "integrationId" TEXT,
    provider TEXT NOT NULL,
    category TEXT NOT NULL,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    "requestData" JSONB,
    "responseData" JSONB,
    "errorMessage" TEXT,
    duration INTEGER,
    "createdAt" TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_integration_logs_tenant_provider ON integration_logs("tenantId", provider);
CREATE INDEX IF NOT EXISTS idx_integration_logs_created_at ON integration_logs("createdAt");
