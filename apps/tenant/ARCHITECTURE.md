# Integrated Tenant Portal Architecture

## 🏗️ Overview

The integrated tenant portal combines the comprehensive healthcare management features from the existing standalone tenant portal with the HealthAI Platform's unified architecture, shared services, and enhanced capabilities.

## 🎯 Architecture Goals

### Integration Objectives
- **Feature Preservation**: Maintain all existing healthcare management functionality
- **Platform Alignment**: Leverage shared services and consistent architecture
- **Performance Enhancement**: Optimize database queries, caching, and monitoring
- **Scalability**: Support multi-tenancy and horizontal scaling
- **Maintainability**: Reduce code duplication and improve consistency

### Design Principles
- **Non-Disruptive**: No impact on other platform portals
- **Backward Compatible**: Preserve existing data and user workflows
- **Future-Proof**: Easy integration of new platform features
- **Security-First**: Enhanced security through platform integration
- **Performance-Optimized**: Built-in monitoring and optimization

## 🏛️ System Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web Browser]
        MOBILE[Mobile App]
    end
    
    subgraph "Load Balancer"
        LB[Load Balancer / CDN]
    end
    
    subgraph "HealthAI Platform"
        subgraph "Tenant Portal"
            TP[Tenant Portal App]
            TPM[Performance Monitoring]
            TPE[Error Recovery]
        end
        
        subgraph "Other Portals"
            PP[Patient Portal]
            DC[Diagnostic Center]
            SA[Super Admin]
        end
        
        subgraph "Shared Services"
            AUTH[Auth Gateway]
            DB[Database Service]
            SVC[Business Services]
            UI[UI Components]
            INT[Integrations]
        end
    end
    
    subgraph "Data Layer"
        MGMT[(Management DB)]
        APP[(Application DB)]
        DIAG[(Diagnostic DB)]
        REDIS[(Redis Cache)]
    end
    
    subgraph "External Services"
        PAY[Payment Gateway]
        TELE[Telehealth Service]
        LAB[Lab Systems]
        PHARM[Pharmacy Systems]
    end
    
    WEB --> LB
    MOBILE --> LB
    LB --> TP
    
    TP --> TPM
    TP --> TPE
    TP --> AUTH
    TP --> DB
    TP --> SVC
    TP --> UI
    TP --> INT
    
    DB --> MGMT
    DB --> APP
    DB --> DIAG
    SVC --> REDIS
    
    INT --> PAY
    INT --> TELE
    INT --> LAB
    INT --> PHARM
```

### Component Architecture

```mermaid
graph LR
    subgraph "Tenant Portal Application"
        subgraph "Presentation Layer"
            PAGES[Next.js Pages]
            COMP[React Components]
            HOOKS[Custom Hooks]
        end
        
        subgraph "API Layer"
            ROUTES[API Routes]
            MIDDLEWARE[Middleware]
            VALIDATION[Validation]
        end
        
        subgraph "Business Logic"
            SERVICES[Service Layer]
            UTILS[Utilities]
            TYPES[Type Definitions]
        end
        
        subgraph "Integration Layer"
            DBCLIENT[Database Client]
            AUTHCLIENT[Auth Client]
            EXTAPI[External APIs]
        end
    end
    
    subgraph "Platform Packages"
        DBPKG[@healthai/database]
        SVCPKG[@healthai/services]
        UIPKG[@healthai/ui]
        INTPKG[@healthai/integrations]
    end
    
    PAGES --> COMP
    COMP --> HOOKS
    ROUTES --> MIDDLEWARE
    MIDDLEWARE --> VALIDATION
    SERVICES --> UTILS
    UTILS --> TYPES
    
    DBCLIENT --> DBPKG
    AUTHCLIENT --> SVCPKG
    COMP --> UIPKG
    EXTAPI --> INTPKG
```

## 📦 Package Structure

### Application Structure
```
apps/tenant/
├── app/                          # Next.js App Router
│   ├── api/                      # API Routes
│   │   ├── appointments/         # Appointment management
│   │   ├── patients/             # Patient management
│   │   ├── laboratory/           # Lab management
│   │   ├── pharmacy/             # Pharmacy operations
│   │   ├── clinical/             # Clinical documentation
│   │   ├── inpatient/            # Inpatient management
│   │   ├── payments/             # Billing and payments
│   │   └── health/               # Health checks
│   ├── dashboard/                # Dashboard pages
│   └── unauthorized/             # Error pages
├── components/                   # React Components
│   ├── appointments/             # Appointment components
│   ├── patients/                 # Patient components
│   ├── laboratory/               # Lab components
│   ├── pharmacy/                 # Pharmacy components
│   ├── clinical/                 # Clinical components
│   ├── inpatient/                # Inpatient components
│   └── ui/                       # Shared UI components
├── lib/                          # Utilities and Services
│   ├── config/                   # Configuration management
│   ├── middleware/               # Custom middleware
│   ├── services/                 # Business logic services
│   ├── utils/                    # Utility functions
│   └── validations/              # Input validation
├── tests/                        # Test suites
│   ├── unit/                     # Unit tests
│   ├── integration/              # Integration tests
│   ├── e2e/                      # End-to-end tests
│   └── migrated/                 # Migrated tests
└── scripts/                      # Deployment and utility scripts
```

### Platform Packages Integration
```
packages/
├── database/                     # Shared database package
│   ├── prisma/                   # Database schemas
│   │   ├── management/           # Platform management schema
│   │   ├── application/          # Application data schema
│   │   └── diagnostic/           # Diagnostic center schema
│   └── src/                      # Database clients and utilities
├── services/                     # Shared business services
│   ├── auth/                     # Authentication services
│   ├── tenant/                   # Tenant management
│   ├── notifications/            # Notification services
│   └── integrations/             # External service integrations
├── ui/                           # Shared UI components
│   ├── components/               # Reusable components
│   ├── themes/                   # Design system
│   └── utils/                    # UI utilities
└── integrations/                 # External service integrations
    ├── payment/                  # Payment gateway integrations
    ├── telehealth/               # Telehealth service integrations
    └── healthcare/               # Healthcare system integrations
```

## 🔄 Data Flow Architecture

### Request Processing Flow

```mermaid
sequenceDiagram
    participant Client
    participant LB as Load Balancer
    participant TP as Tenant Portal
    participant AUTH as Auth Service
    participant DB as Database
    participant CACHE as Redis Cache
    participant EXT as External Services
    
    Client->>LB: HTTP Request
    LB->>TP: Route Request
    
    TP->>TP: Performance Tracking Start
    TP->>AUTH: Validate Session
    AUTH-->>TP: Session Valid
    
    TP->>CACHE: Check Cache
    alt Cache Hit
        CACHE-->>TP: Cached Data
    else Cache Miss
        TP->>DB: Query Database
        DB-->>TP: Data Response
        TP->>CACHE: Store in Cache
    end
    
    opt External Service Call
        TP->>EXT: API Request
        EXT-->>TP: API Response
    end
    
    TP->>TP: Performance Tracking End
    TP-->>Client: HTTP Response
```

### Database Integration Flow

```mermaid
graph TD
    subgraph "Application Layer"
        API[API Routes]
        SVC[Service Layer]
    end
    
    subgraph "Database Abstraction"
        CLIENT[Optimized DB Client]
        CACHE[Query Cache]
        MONITOR[Performance Monitor]
    end
    
    subgraph "Platform Database Package"
        MGMT_CLIENT[Management Client]
        APP_CLIENT[Application Client]
        DIAG_CLIENT[Diagnostic Client]
    end
    
    subgraph "Database Layer"
        MGMT_DB[(Management DB)]
        APP_DB[(Application DB)]
        DIAG_DB[(Diagnostic DB)]
    end
    
    API --> SVC
    SVC --> CLIENT
    CLIENT --> CACHE
    CLIENT --> MONITOR
    
    CLIENT --> MGMT_CLIENT
    CLIENT --> APP_CLIENT
    CLIENT --> DIAG_CLIENT
    
    MGMT_CLIENT --> MGMT_DB
    APP_CLIENT --> APP_DB
    DIAG_CLIENT --> DIAG_DB
```

## 🔐 Security Architecture

### Authentication and Authorization

```mermaid
graph TB
    subgraph "Client"
        USER[User Browser]
    end
    
    subgraph "Tenant Portal"
        MIDDLEWARE[Auth Middleware]
        PROTECTED[Protected Routes]
        API[API Endpoints]
    end
    
    subgraph "Platform Auth"
        GATEWAY[Auth Gateway]
        SESSION[Session Store]
        RBAC[Role-Based Access]
    end
    
    subgraph "Data Security"
        ENCRYPTION[Data Encryption]
        ISOLATION[Tenant Isolation]
        AUDIT[Audit Logging]
    end
    
    USER --> MIDDLEWARE
    MIDDLEWARE --> GATEWAY
    GATEWAY --> SESSION
    GATEWAY --> RBAC
    
    MIDDLEWARE --> PROTECTED
    PROTECTED --> API
    
    API --> ENCRYPTION
    API --> ISOLATION
    API --> AUDIT
```

### Multi-Tenancy Security

```mermaid
graph LR
    subgraph "Tenant A"
        TA_USER[Users]
        TA_DATA[Data]
    end
    
    subgraph "Tenant B"
        TB_USER[Users]
        TB_DATA[Data]
    end
    
    subgraph "Security Layer"
        ISOLATION[Tenant Isolation]
        VALIDATION[Data Validation]
        ENCRYPTION[Encryption]
    end
    
    subgraph "Database"
        SHARED_DB[(Shared Database)]
    end
    
    TA_USER --> ISOLATION
    TB_USER --> ISOLATION
    
    ISOLATION --> VALIDATION
    VALIDATION --> ENCRYPTION
    ENCRYPTION --> SHARED_DB
    
    TA_DATA -.-> SHARED_DB
    TB_DATA -.-> SHARED_DB
```

## 🚀 Performance Architecture

### Caching Strategy

```mermaid
graph TB
    subgraph "Client Side"
        BROWSER[Browser Cache]
        SWR[SWR Cache]
    end
    
    subgraph "Application Layer"
        QUERY[Query Cache]
        MEMORY[Memory Cache]
    end
    
    subgraph "Infrastructure"
        REDIS[Redis Cache]
        CDN[CDN Cache]
    end
    
    subgraph "Database"
        DB[(Database)]
    end
    
    BROWSER --> SWR
    SWR --> QUERY
    QUERY --> MEMORY
    MEMORY --> REDIS
    REDIS --> DB
    
    CDN --> BROWSER
```

### Performance Monitoring

```mermaid
graph LR
    subgraph "Application"
        REQUEST[Request Handler]
        TRACKER[Performance Tracker]
        LOGGER[Error Logger]
    end
    
    subgraph "Metrics Collection"
        METRICS[Metrics Store]
        ALERTS[Alert Manager]
    end
    
    subgraph "External Services"
        MONITORING[Monitoring Service]
        LOGGING[Logging Service]
    end
    
    REQUEST --> TRACKER
    REQUEST --> LOGGER
    
    TRACKER --> METRICS
    LOGGER --> METRICS
    
    METRICS --> ALERTS
    METRICS --> MONITORING
    METRICS --> LOGGING
```

## 🔧 Integration Patterns

### Platform Service Integration

```typescript
// Database Integration Pattern
import { getApplicationClient } from '@healthai/database'

export class PatientService {
  private db = getApplicationClient(this.tenantId)
  
  async findPatients(filters: PatientFilters) {
    return this.db.patient.findMany({
      where: {
        tenantId: this.tenantId,
        ...filters
      }
    })
  }
}

// Authentication Integration Pattern
import { validateSession } from '@healthai/services'

export async function GET(request: NextRequest) {
  const session = await validateSession(request)
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  // Process authenticated request
}

// UI Component Integration Pattern
import { Button, Card } from '@healthai/ui'
import { PatientForm } from '@/components/patients/patient-form'

export function PatientCard({ patient }: { patient: Patient }) {
  return (
    <Card>
      <PatientForm patient={patient} />
      <Button variant="primary">Save Changes</Button>
    </Card>
  )
}
```

### Error Handling Pattern

```typescript
import { withErrorRecovery, createErrorResponse } from '@/lib/utils/error-recovery'

export const GET = withErrorRecovery(
  async (request: NextRequest) => {
    // API logic here
    return NextResponse.json({ data: 'success' })
  },
  {
    maxRetries: 3,
    fallbackValue: { data: [] },
    notifyUser: true
  }
)
```

### Performance Optimization Pattern

```typescript
import { createOptimizedClient } from '@/lib/utils/performance-optimization'

export class AppointmentService {
  private client = createOptimizedClient(this.tenantId)
  
  async getAppointments(page: number, pageSize: number) {
    return this.client.paginatedQuery(
      (db, skip, take) => db.appointment.findMany({
        where: { tenantId: this.tenantId },
        skip,
        take,
        include: { patient: true, doctor: true }
      }),
      (db) => db.appointment.count({
        where: { tenantId: this.tenantId }
      }),
      page,
      pageSize,
      { cache: true, cacheTTL: 300000 } // 5 minutes
    )
  }
}
```

## 📊 Monitoring and Observability

### Health Check Architecture

```mermaid
graph TB
    subgraph "Health Checks"
        CONFIG[Configuration Check]
        DB[Database Check]
        AUTH[Auth Gateway Check]
        PERF[Performance Check]
        REDIS[Redis Check]
    end
    
    subgraph "Metrics Collection"
        RESPONSE[Response Time]
        MEMORY[Memory Usage]
        QUERIES[Query Performance]
        ERRORS[Error Rates]
    end
    
    subgraph "External Monitoring"
        PROMETHEUS[Prometheus]
        DATADOG[DataDog]
        CUSTOM[Custom Service]
    end
    
    CONFIG --> RESPONSE
    DB --> RESPONSE
    AUTH --> RESPONSE
    PERF --> MEMORY
    REDIS --> QUERIES
    
    RESPONSE --> PROMETHEUS
    MEMORY --> DATADOG
    QUERIES --> CUSTOM
    ERRORS --> PROMETHEUS
```

### Performance Metrics

| Metric Category | Key Metrics | Thresholds |
|----------------|-------------|------------|
| **Response Time** | API endpoint response time | < 5000ms |
| **Database** | Query execution time | < 1000ms |
| **Memory** | Heap usage | < 500MB |
| **Throughput** | Requests per second | Monitor trends |
| **Error Rate** | Failed requests percentage | < 5% |
| **Availability** | Uptime percentage | > 99.9% |

## 🔄 Deployment Architecture

### Multi-Environment Setup

```mermaid
graph TB
    subgraph "Development"
        DEV[Local Development]
        DEV_DB[(Local Database)]
    end
    
    subgraph "Staging"
        STAGE[Staging Environment]
        STAGE_DB[(Staging Database)]
    end
    
    subgraph "Production"
        PROD[Production Cluster]
        PROD_DB[(Production Database)]
        LB[Load Balancer]
    end
    
    DEV --> DEV_DB
    STAGE --> STAGE_DB
    PROD --> PROD_DB
    LB --> PROD
```

### Container Architecture

```dockerfile
# Multi-stage build for optimization
FROM node:18-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production

FROM node:18-alpine AS runner
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY . .
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1
CMD ["npm", "start"]
```

## 🎯 Scalability Considerations

### Horizontal Scaling

- **Stateless Design**: All session data stored in Redis or database
- **Load Balancing**: Multiple instances behind load balancer
- **Database Scaling**: Read replicas for heavy read workloads
- **Caching**: Multi-level caching strategy reduces database load

### Performance Optimization

- **Query Optimization**: Optimized database queries with proper indexing
- **Connection Pooling**: Efficient database connection management
- **Batch Processing**: Bulk operations for improved throughput
- **Lazy Loading**: Components and data loaded on demand

### Resource Management

- **Memory Management**: Efficient memory usage with garbage collection
- **CPU Optimization**: Async processing and non-blocking operations
- **I/O Optimization**: Efficient file and network operations
- **Monitoring**: Real-time resource usage monitoring and alerting

The integrated tenant portal architecture provides a robust, scalable, and maintainable foundation for comprehensive healthcare management while leveraging the benefits of platform integration and shared services.