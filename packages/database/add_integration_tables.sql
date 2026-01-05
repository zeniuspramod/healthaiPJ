-- Add Integration and IntegrationLog tables to diagnostic database

CREATE TABLE IF NOT EXISTS integrations (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    name TEXT NOT NULL,
    provider TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT DEFAULT 'inactive',
    is_primary BOOLEAN DEFAULT false,
    priority INTEGER DEFAULT 0,
    config JSONB NOT NULL,
    metadata JSONB,
    health_status TEXT,
    last_health_check TIMESTAMP,
    usage_stats JSONB,
    assignment_id TEXT,
    is_override BOOLEAN DEFAULT false,
    overrides_integration_id TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(tenant_id, provider, name)
);

CREATE INDEX IF NOT EXISTS idx_integrations_tenant_category ON integrations(tenant_id, category);
CREATE INDEX IF NOT EXISTS idx_integrations_tenant_primary ON integrations(tenant_id, is_primary);
CREATE INDEX IF NOT EXISTS idx_integrations_assignment ON integrations(assignment_id);
CREATE INDEX IF NOT EXISTS idx_integrations_override ON integrations(is_override);

CREATE TABLE IF NOT EXISTS integration_logs (
    id TEXT PRIMARY KEY,
    tenant_id TEXT NOT NULL,
    integration_id TEXT,
    provider TEXT NOT NULL,
    category TEXT NOT NULL,
    action TEXT NOT NULL,
    status TEXT NOT NULL,
    request_data JSONB,
    response_data JSONB,
    error_message TEXT,
    duration INTEGER,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_integration_logs_tenant_provider ON integration_logs(tenant_id, provider);
CREATE INDEX IF NOT EXISTS idx_integration_logs_created_at ON integration_logs(created_at);
