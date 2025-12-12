# Super Admin Portal - API Endpoints Documentation

## Authentication Endpoints

### POST /api/auth/[...nextauth]
NextAuth.js authentication endpoints for super admin login/logout.

**Request Body:**
```json
{
  "email": "admin@healthai.com",
  "password": "securePassword123"
}
```

**Response:**
```json
{
  "user": {
    "id": "clx123...",
    "email": "admin@healthai.com",
    "name": "John Admin",
    "role": "super_admin"
  },
  "expires": "2024-01-01T00:00:00.000Z"
}
```

## Tenant Management Endpoints

### GET /api/tenants
Retrieve all tenants with filtering and pagination.

**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `status` (string): Filter by status (active, inactive, suspended)
- `type` (string): Filter by type (hospital, clinic, practice)
- `search` (string): Search by name or email
- `deploymentModel` (string): Filter by deployment model (shared, isolated)

**Response:**
```json
{
  "tenants": [
    {
      "id": "clx123...",
      "name": "City General Hospital",
      "type": "hospital",
      "status": "active",
      "email": "admin@citygeneral.com",
      "phone": "+1-555-0123",
      "deploymentModel": "isolated",
      "subdomain": "citygeneral",
      "currentUserCount": 45,
      "maxUsers": 100,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 25,
    "totalPages": 3
  }
}
```

### POST /api/tenants
Create a new tenant.

**Request Body:**
```json
{
  "name": "New Medical Center",
  "type": "clinic",
  "email": "admin@newmedical.com",
  "phone": "+1-555-0456",
  "deploymentModel": "shared",
  "subdomain": "newmedical",
  "maxUsers": 50,
  "storageQuotaMB": 2000,
  "timezone": "America/New_York",
  "workingHoursStart": "08:00",
  "workingHoursEnd": "18:00",
  "appointmentDuration": 30,
  "primaryContactName": "Dr. Jane Smith",
  "primaryContactEmail": "jane.smith@newmedical.com",
  "primaryContactPhone": "+1-555-0789"
}
```

**Response:**
```json
{
  "id": "clx456...",
  "name": "New Medical Center",
  "status": "active",
  "subdomain": "newmedical",
  "createdAt": "2024-01-01T00:00:00.000Z"
}
```

### GET /api/tenants/[id]
Retrieve detailed information about a specific tenant.

**Response:**
```json
{
  "id": "clx123...",
  "name": "City General Hospital",
  "type": "hospital",
  "status": "active",
  "email": "admin@citygeneral.com",
  "phone": "+1-555-0123",
  "deploymentModel": "isolated",
  "subdomain": "citygeneral",
  "maxUsers": 100,
  "currentUserCount": 45,
  "storageQuotaMB": 5000,
  "apiRateLimit": 2000,
  "timezone": "America/New_York",
  "workingHoursStart": "07:00",
  "workingHoursEnd": "19:00",
  "appointmentDuration": 30,
  "primaryContactName": "Dr. John Doe",
  "primaryContactEmail": "john.doe@citygeneral.com",
  "primaryContactPhone": "+1-555-0123",
  "databaseInstance": {
    "host": "db-citygeneral.healthai.com",
    "status": "active",
    "version": "15.4"
  },
  "metrics": {
    "activeUsers": 42,
    "totalUsers": 45,
    "storageUsedMB": 1250.5,
    "apiCallsToday": 1543,
    "lastActivityAt": "2024-01-01T12:30:00.000Z"
  },
  "subscriptions": [
    {
      "id": "sub123...",
      "planName": "Professional",
      "status": "active",
      "startDate": "2024-01-01T00:00:00.000Z",
      "endDate": "2024-12-31T23:59:59.000Z"
    }
  ],
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

### PUT /api/tenants/[id]
Update tenant configuration.

**Request Body:**
```json
{
  "name": "Updated Hospital Name",
  "maxUsers": 150,
  "storageQuotaMB": 7500,
  "timezone": "America/Chicago",
  "workingHoursStart": "06:00",
  "workingHoursEnd": "20:00"
}
```

### DELETE /api/tenants/[id]
Soft delete a tenant (sets status to inactive).

**Response:**
```json
{
  "message": "Tenant successfully deactivated",
  "id": "clx123..."
}
```

### POST /api/tenants/[id]/provision-database
Provision an isolated database for a tenant.

**Request Body:**
```json
{
  "databaseName": "citygeneral_prod",
  "region": "us-east-1",
  "instanceType": "db.t3.medium",
  "storageGB": 100,
  "backupRetentionDays": 30
}
```

**Response:**
```json
{
  "databaseInstance": {
    "id": "db123...",
    "host": "db-citygeneral.healthai.com",
    "port": 5432,
    "database": "citygeneral_prod",
    "status": "provisioning",
    "estimatedCompletionTime": "2024-01-01T01:00:00.000Z"
  }
}
```

## Integration Management Endpoints

### GET /api/integration-templates
Retrieve all integration templates.

**Query Parameters:**
- `category` (string): Filter by category
- `provider` (string): Filter by provider
- `isPopular` (boolean): Filter popular templates
- `isDeprecated` (boolean): Include/exclude deprecated templates

**Response:**
```json
{
  "templates": [
    {
      "id": "int123...",
      "name": "Twilio SMS",
      "provider": "twilio",
      "category": "communication",
      "description": "SMS messaging integration with Twilio",
      "isPopular": true,
      "isDeprecated": false,
      "configSchema": {
        "type": "object",
        "properties": {
          "accountSid": { "type": "string", "required": true },
          "authToken": { "type": "string", "required": true },
          "phoneNumber": { "type": "string", "required": true }
        }
      },
      "documentation": "https://docs.healthai.com/integrations/twilio",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### POST /api/integration-templates
Create a new integration template.

**Request Body:**
```json
{
  "name": "Custom EHR Integration",
  "provider": "custom-ehr",
  "category": "external-system",
  "description": "Integration with custom EHR system",
  "configSchema": {
    "type": "object",
    "properties": {
      "apiUrl": { "type": "string", "required": true },
      "apiKey": { "type": "string", "required": true },
      "version": { "type": "string", "default": "v1" }
    }
  },
  "documentation": "Integration documentation here..."
}
```

### GET /api/integration-assignments
Retrieve integration assignments for tenants.

**Query Parameters:**
- `tenantId` (string): Filter by tenant
- `templateId` (string): Filter by template
- `isShared` (boolean): Filter shared integrations

**Response:**
```json
{
  "assignments": [
    {
      "id": "assign123...",
      "templateId": "int123...",
      "tenantId": "clx123...",
      "tenantName": "City General Hospital",
      "templateName": "Twilio SMS",
      "provider": "twilio",
      "category": "communication",
      "isShared": false,
      "requestsPerDay": 1000,
      "requestsPerMonth": 30000,
      "assignedAt": "2024-01-01T00:00:00.000Z",
      "assignedBy": "admin123..."
    }
  ]
}
```

### POST /api/integration-assignments
Assign an integration template to a tenant.

**Request Body:**
```json
{
  "templateId": "int123...",
  "tenantId": "clx123...",
  "isShared": false,
  "requestsPerDay": 1000,
  "requestsPerMonth": 30000,
  "rateLimit": 100,
  "enforcementPolicy": "throttle"
}
```

## License Management Endpoints

### GET /api/licenses
Retrieve all license types.

**Response:**
```json
{
  "licenseTypes": [
    {
      "id": "lic123...",
      "key": "basic-user",
      "name": "Basic User License",
      "description": "Standard user access license",
      "category": "user-access",
      "hasQuantity": true,
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### POST /api/licenses
Create a new license type.

**Request Body:**
```json
{
  "key": "premium-user",
  "name": "Premium User License",
  "description": "Advanced user access with premium features",
  "category": "user-access",
  "hasQuantity": true
}
```

### GET /api/licenses/assignments
Retrieve license assignments for tenants.

**Query Parameters:**
- `tenantId` (string): Filter by tenant
- `licenseTypeId` (string): Filter by license type

**Response:**
```json
{
  "assignments": [
    {
      "subscriptionId": "sub123...",
      "tenantId": "clx123...",
      "tenantName": "City General Hospital",
      "licenseTypeId": "lic123...",
      "licenseTypeName": "Basic User License",
      "quantity": 50,
      "isActive": true,
      "activatedAt": "2024-01-01T00:00:00.000Z",
      "expiresAt": "2024-12-31T23:59:59.000Z"
    }
  ]
}
```

### POST /api/licenses/assign
Assign licenses to a tenant.

**Request Body:**
```json
{
  "tenantId": "clx123...",
  "licenseTypeId": "lic123...",
  "quantity": 25,
  "expiresAt": "2024-12-31T23:59:59.000Z"
}
```

## Subscription Management Endpoints

### GET /api/subscription-plans
Retrieve all subscription plans.

**Response:**
```json
{
  "plans": [
    {
      "id": "plan123...",
      "name": "Professional Plan",
      "description": "Advanced features for growing practices",
      "planType": "professional",
      "price": 299.99,
      "currency": "USD",
      "billingCycle": "monthly",
      "licenseTypes": [
        {
          "licenseTypeId": "lic123...",
          "licenseTypeName": "Basic User License",
          "quantity": 50
        }
      ],
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### POST /api/subscription-plans
Create a new subscription plan.

**Request Body:**
```json
{
  "name": "Enterprise Plan",
  "description": "Full-featured plan for large organizations",
  "planType": "enterprise",
  "price": 999.99,
  "currency": "USD",
  "billingCycle": "monthly",
  "licenseTypes": [
    {
      "licenseTypeId": "lic123...",
      "quantity": 200
    }
  ]
}
```

### GET /api/subscriptions
Retrieve tenant subscriptions.

**Query Parameters:**
- `tenantId` (string): Filter by tenant
- `status` (string): Filter by status
- `planType` (string): Filter by plan type

**Response:**
```json
{
  "subscriptions": [
    {
      "id": "sub123...",
      "tenantId": "clx123...",
      "tenantName": "City General Hospital",
      "planId": "plan123...",
      "planName": "Professional Plan",
      "planType": "professional",
      "status": "active",
      "billingCycle": "monthly",
      "price": 299.99,
      "currency": "USD",
      "startDate": "2024-01-01T00:00:00.000Z",
      "endDate": "2024-12-31T23:59:59.000Z",
      "renewalDate": "2024-02-01T00:00:00.000Z",
      "autoRenew": true,
      "licenses": [
        {
          "licenseTypeId": "lic123...",
          "licenseTypeName": "Basic User License",
          "quantity": 50,
          "isActive": true
        }
      ]
    }
  ]
}
```

## Analytics Endpoints

### GET /api/analytics/overview
Platform overview analytics.

**Response:**
```json
{
  "overview": {
    "totalTenants": 125,
    "activeTenants": 118,
    "totalUsers": 5420,
    "activeUsers": 4890,
    "totalRevenue": 125000.00,
    "monthlyRecurringRevenue": 45000.00,
    "averageRevenuePerTenant": 1000.00,
    "churnRate": 2.5,
    "growthRate": 15.2
  },
  "trends": {
    "tenantGrowth": [
      { "month": "2024-01", "count": 100 },
      { "month": "2024-02", "count": 110 },
      { "month": "2024-03", "count": 125 }
    ],
    "revenueGrowth": [
      { "month": "2024-01", "revenue": 35000.00 },
      { "month": "2024-02", "revenue": 40000.00 },
      { "month": "2024-03", "revenue": 45000.00 }
    ]
  }
}
```

### GET /api/analytics/tenant-growth
Tenant growth analytics.

**Query Parameters:**
- `period` (string): Time period (7d, 30d, 90d, 1y)
- `groupBy` (string): Group by (day, week, month)

**Response:**
```json
{
  "growth": [
    {
      "period": "2024-01",
      "newTenants": 15,
      "churnedTenants": 2,
      "netGrowth": 13,
      "totalTenants": 100
    }
  ],
  "summary": {
    "totalGrowth": 25,
    "averageMonthlyGrowth": 8.3,
    "growthRate": 25.0
  }
}
```

### GET /api/analytics/license-utilization
License utilization analytics.

**Response:**
```json
{
  "utilization": [
    {
      "licenseTypeId": "lic123...",
      "licenseTypeName": "Basic User License",
      "totalAssigned": 2500,
      "totalUsed": 2100,
      "utilizationRate": 84.0,
      "revenue": 25000.00
    }
  ],
  "summary": {
    "totalLicenses": 5000,
    "totalUsed": 4200,
    "overallUtilization": 84.0,
    "totalRevenue": 50000.00
  }
}
```

## Settings Endpoints

### GET /api/settings/super-admins
Retrieve all super admin users.

**Response:**
```json
{
  "superAdmins": [
    {
      "id": "admin123...",
      "email": "john.admin@healthai.com",
      "firstName": "John",
      "lastName": "Admin",
      "role": "super_admin",
      "isActive": true,
      "lastLoginAt": "2024-01-01T12:00:00.000Z",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

### POST /api/settings/super-admins
Create a new super admin user.

**Request Body:**
```json
{
  "email": "jane.admin@healthai.com",
  "firstName": "Jane",
  "lastName": "Admin",
  "phone": "+1-555-0123",
  "password": "securePassword123"
}
```

### GET /api/settings/api-keys
Retrieve API keys for super admin.

**Response:**
```json
{
  "apiKeys": [
    {
      "id": "key123...",
      "label": "Production API Key",
      "hashedKey": "sk_live_...",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "lastUsedAt": "2024-01-01T12:00:00.000Z",
      "expiresAt": "2024-12-31T23:59:59.000Z",
      "isActive": true,
      "usageCount": 1543
    }
  ]
}
```

### POST /api/settings/api-keys
Generate a new API key.

**Request Body:**
```json
{
  "label": "Development API Key",
  "expiresAt": "2024-12-31T23:59:59.000Z"
}
```

**Response:**
```json
{
  "apiKey": {
    "id": "key456...",
    "label": "Development API Key",
    "key": "sk_dev_1234567890abcdef...",
    "hashedKey": "sk_dev_...",
    "expiresAt": "2024-12-31T23:59:59.000Z"
  }
}
```

## Audit & Monitoring Endpoints

### GET /api/audit-logs
Retrieve audit logs.

**Query Parameters:**
- `adminId` (string): Filter by admin user
- `action` (string): Filter by action type
- `entityType` (string): Filter by entity type
- `severity` (string): Filter by severity level
- `startDate` (string): Start date filter
- `endDate` (string): End date filter
- `page` (number): Page number
- `limit` (number): Items per page

**Response:**
```json
{
  "logs": [
    {
      "id": "log123...",
      "adminId": "admin123...",
      "adminType": "super_admin",
      "action": "tenant_created",
      "entityType": "tenant",
      "entityId": "clx123...",
      "beforeState": null,
      "afterState": {
        "name": "New Medical Center",
        "status": "active"
      },
      "ipAddress": "192.168.1.100",
      "userAgent": "Mozilla/5.0...",
      "severity": "info",
      "createdAt": "2024-01-01T12:00:00.000Z"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 50,
    "total": 1250,
    "totalPages": 25
  }
}
```

### GET /api/database-statistics
Retrieve database performance statistics.

**Response:**
```json
{
  "statistics": {
    "totalConnections": 45,
    "activeConnections": 12,
    "maxConnections": 100,
    "queryPerformance": {
      "averageQueryTime": 15.5,
      "slowQueries": 3,
      "totalQueries": 15420
    },
    "storage": {
      "totalSize": "2.5GB",
      "indexSize": "512MB",
      "freeSpace": "7.5GB"
    },
    "replication": {
      "status": "healthy",
      "lag": "0ms",
      "lastBackup": "2024-01-01T06:00:00.000Z"
    }
  }
}
```