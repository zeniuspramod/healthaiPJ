# Super Admin Portal - Design Documentation

## Overview

The Super Admin Portal is the central management system for the entire healthcare platform. It provides system-wide administration capabilities including tenant management, database provisioning, integration management, and platform analytics.

## Architecture

### System Architecture
- **Framework**: Next.js 16.0.7 with React 19.2.0
- **Language**: TypeScript 5.x
- **Database**: PostgreSQL with Prisma ORM 5.22.0
- **Authentication**: NextAuth.js 5.0.0-beta.30
- **UI Framework**: Tailwind CSS 4.x with shadcn/ui components
- **Testing**: Vitest 4.0.15 with fast-check for property-based testing

### Deployment Model
- **Port**: Default (3000)
- **Environment**: Standalone application
- **Database**: Dedicated Super Admin database
- **Access Pattern**: Direct admin access, no multi-tenancy

## Database Schema

### Core Models

#### SuperAdmin
```prisma
model SuperAdmin {
  id                    String                 @id @default(cuid())
  email                 String                 @unique
  password              String
  firstName             String
  lastName              String
  role                  String                 @default("super_admin")
  phone                 String?
  avatar                String?
  isActive              Boolean                @default(true)
  lastLoginAt           DateTime?
  passwordChangedAt     DateTime?              @default(now())
  createdBy             String?
  createdAt             DateTime               @default(now())
  updatedAt             DateTime               @updatedAt
}
```

#### Tenant
```prisma
model Tenant {
  id                     String                  @id @default(cuid())
  name                   String
  type                   String
  status                 String                  @default("active")
  email                  String                  @unique
  phone                  String
  deploymentModel        String                  @default("shared") // 'shared' | 'isolated'
  dedicatedDatabaseUrl   String?                 // Encrypted connection string
  subdomain              String?                 @unique
  // ... extensive tenant configuration fields
}
```

### Key Features

#### 1. Multi-Tenant Management
- **Tenant Provisioning**: Complete tenant lifecycle management
- **Database Strategy**: Support for both shared and isolated database deployments
- **Subdomain Management**: Automatic subdomain allocation and routing
- **Hierarchy Support**: Parent-child tenant relationships

#### 2. Database Management
- **Provisioning**: Automated database creation for isolated tenants
- **Connection Management**: Encrypted connection string storage
- **Migration Support**: Database schema migration tools
- **Backup Scheduling**: Automated backup configuration

#### 3. Integration Hub
- **Template Management**: Centralized integration template library
- **Assignment Control**: Granular integration assignment to tenants
- **Usage Analytics**: Integration usage tracking and analytics
- **Health Monitoring**: Real-time integration health checks

#### 4. License Management
- **License Types**: Flexible license type definitions
- **Subscription Plans**: Comprehensive subscription plan management
- **Usage Tracking**: Real-time license utilization monitoring
- **Billing Integration**: Subscription and billing cycle management

## API Architecture

### Authentication & Authorization
```typescript
// Super Admin specific authentication
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      // Super admin credential validation
      async authorize(credentials) {
        // Validate against SuperAdmin table
        // Role-based access control
      }
    })
  ]
}
```

### API Endpoints Structure

#### Tenant Management
- `GET /api/tenants` - List all tenants with filtering
- `POST /api/tenants` - Create new tenant
- `GET /api/tenants/[id]` - Get tenant details
- `PUT /api/tenants/[id]` - Update tenant configuration
- `DELETE /api/tenants/[id]` - Delete tenant (with cleanup)
- `POST /api/tenants/[id]/provision-database` - Provision isolated database

#### Integration Management
- `GET /api/integration-templates` - List integration templates
- `POST /api/integration-templates` - Create integration template
- `GET /api/integration-assignments` - List tenant assignments
- `POST /api/integration-assignments` - Assign integration to tenant

#### License Management
- `GET /api/licenses` - List license types
- `POST /api/licenses` - Create license type
- `GET /api/subscriptions` - List subscriptions
- `POST /api/subscriptions` - Create subscription

#### Analytics
- `GET /api/analytics/overview` - Platform overview metrics
- `GET /api/analytics/tenant-growth` - Tenant growth analytics
- `GET /api/analytics/license-utilization` - License usage analytics

## Component Architecture

### Layout Structure
```
SuperAdminLayout
├── Navigation Sidebar
│   ├── Dashboard
│   ├── Tenants
│   ├── Integrations
│   ├── Licenses
│   ├── Analytics
│   └── Settings
└── Main Content Area
    └── Tab-based Interface
```

### Key Components

#### 1. Tenant Management Components
- **TenantOnboardingWizard**: Multi-step tenant creation
- **TenantDetailsTab**: Comprehensive tenant information
- **DatabaseProvisioningWizard**: Database setup automation
- **TenantHierarchyTree**: Visual tenant hierarchy display

#### 2. Integration Components
- **IntegrationTemplateForm**: Template creation and editing
- **AssignIntegrationDialog**: Integration assignment interface
- **IntegrationAnalytics**: Usage and health monitoring

#### 3. License Components
- **LicenseUsageChart**: Visual license utilization
- **SubscriptionManagement**: Subscription lifecycle management
- **BulkLicenseAssignment**: Batch license operations

## Security Architecture

### Authentication Flow
1. **Super Admin Login**: Credential-based authentication
2. **Session Management**: JWT-based session handling
3. **Role Verification**: Super admin role enforcement
4. **API Protection**: All endpoints require authentication

### Data Security
- **Encryption**: Database connection strings encrypted at rest
- **API Keys**: Secure API key generation and management
- **Audit Logging**: Comprehensive audit trail for all operations
- **Access Control**: Granular permission system

### Database Security
- **Connection Pooling**: Secure database connection management
- **Query Sanitization**: Prisma ORM prevents SQL injection
- **Backup Encryption**: Encrypted database backups
- **Access Logging**: Database access audit trails

## Integration Points

### External Systems
- **Tenant Portals**: API-based communication with tenant instances
- **Patient Portals**: Indirect communication through tenant portals
- **Third-party Services**: Integration template management
- **Monitoring Systems**: Health check and metrics collection

### API Communication
```typescript
// Example tenant API communication
const tenantApiClient = {
  async updateTenantConfig(tenantId: string, config: TenantConfig) {
    return fetch(`${tenantApiUrl}/api/config`, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${tenantApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(config)
    })
  }
}
```

## Performance Considerations

### Database Optimization
- **Indexing Strategy**: Comprehensive database indexing
- **Query Optimization**: Efficient Prisma queries
- **Connection Pooling**: Optimized database connections
- **Caching**: Strategic caching for frequently accessed data

### Scalability
- **Horizontal Scaling**: Support for multiple super admin instances
- **Load Balancing**: Database load distribution
- **Async Processing**: Background job processing for heavy operations
- **Resource Monitoring**: Real-time resource usage tracking

## Monitoring & Analytics

### System Metrics
- **Tenant Growth**: New tenant registration trends
- **License Utilization**: License usage patterns
- **Integration Health**: Integration uptime and performance
- **Database Performance**: Query performance and resource usage

### Operational Metrics
- **User Activity**: Super admin activity tracking
- **API Usage**: Endpoint usage statistics
- **Error Rates**: System error monitoring
- **Response Times**: Performance monitoring

## Development Guidelines

### Code Organization
```
super-admin-portal/
├── app/                    # Next.js app directory
│   ├── api/               # API routes
│   ├── dashboard/         # Dashboard pages
│   ├── tenants/          # Tenant management
│   ├── integrations/     # Integration management
│   └── analytics/        # Analytics pages
├── components/           # React components
│   ├── super-admin/     # Domain-specific components
│   └── ui/              # Reusable UI components
├── lib/                 # Utility libraries
│   ├── services/        # Business logic services
│   ├── utils/           # Helper functions
│   └── validations/     # Input validation schemas
└── prisma/             # Database schema and migrations
```

### Testing Strategy
- **Unit Tests**: Component and service testing
- **Integration Tests**: API endpoint testing
- **Property-Based Tests**: Business logic validation
- **E2E Tests**: Critical workflow testing

### Deployment
- **Environment Configuration**: Multi-environment support
- **Database Migrations**: Automated schema updates
- **Health Checks**: Application health monitoring
- **Rollback Strategy**: Safe deployment rollback procedures