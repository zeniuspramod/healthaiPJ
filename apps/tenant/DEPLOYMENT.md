# Integrated Tenant Portal Deployment Guide

This guide covers deployment of the integrated HealthAI Platform Tenant Portal, which combines the comprehensive healthcare management features from the existing standalone tenant portal with the platform's unified architecture.

## 🚀 Integration Overview

The integrated tenant portal includes:
- **Complete Feature Set**: All healthcare management modules from the existing tenant portal
- **Platform Integration**: Unified authentication, database, and configuration management
- **Enhanced Performance**: Optimized database queries, caching, and monitoring
- **Comprehensive Testing**: Unit, integration, and end-to-end test coverage
- **Production Ready**: Performance monitoring, error recovery, and health checks

## Prerequisites

- Node.js 18+ 
- PostgreSQL 15+
- Redis (optional but recommended for performance)
- Docker (for containerized deployment)
- HealthAI Platform packages (`@healthai/database`, `@healthai/services`, `@healthai/ui`)

## 📋 Pre-Deployment Checklist

### Integration Verification
- [ ] All existing tenant portal features migrated and functional
- [ ] Database schema integration completed
- [ ] Authentication system aligned with platform
- [ ] API routes updated for platform compatibility
- [ ] Component library migrated and enhanced
- [ ] Configuration consolidated with platform standards
- [ ] Performance monitoring implemented
- [ ] Error handling and recovery procedures active

### Platform Isolation Verification
- [ ] Other portals (patient, diagnostic, super-admin) unaffected
- [ ] Shared packages only have additive changes
- [ ] Multi-tenancy features preserved and enhanced
- [ ] No breaking changes to platform APIs

## Environment Configuration

### 1. Environment Files

Copy the appropriate environment template:

```bash
# For development
cp .env.example .env

# For production
cp .env.production.example .env.production
```

### 2. Required Environment Variables

#### Core Platform Variables
| Variable | Description | Required | Example |
|----------|-------------|----------|---------|
| `MANAGEMENT_DATABASE_URL` | Management database connection | ✅ | `postgresql://user:pass@host:5432/management` |
| `DATABASE_URL` | Application database connection | ✅ | `postgresql://user:pass@host:5432/application` |
| `DATABASE_ENCRYPTION_KEY` | 32-byte base64 encryption key | ✅ | `MTIzNDU2Nzg5MDEyMzQ1Njc4OTAxMjM0NTY3ODkwMTI=` |
| `AUTH_GATEWAY_URL` | Auth gateway service URL | ✅ | `https://auth.healthai.com` |
| `SESSION_SECRET` | Session encryption secret | ✅ | `your-secure-session-secret` |
| `SUPER_ADMIN_API_BASE_URL` | Super admin API URL | ✅ | `https://api.healthai.com` |
| `SUPER_ADMIN_API_KEY` | Super admin API key | ✅ | `your-api-key` |

#### Performance Monitoring Variables
| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `PERFORMANCE_MONITORING` | Enable performance monitoring | ❌ | `true` (dev), `false` (prod) |
| `SLOW_QUERY_THRESHOLD` | Slow query threshold (ms) | ❌ | `1000` |
| `MEMORY_THRESHOLD` | Memory usage threshold (MB) | ❌ | `500` |
| `RESPONSE_TIME_THRESHOLD` | Response time threshold (ms) | ❌ | `5000` |
| `MONITORING_ENDPOINT` | External monitoring service URL | ❌ | - |
| `MONITORING_API_KEY` | Monitoring service API key | ❌ | - |
| `LOGGING_ENDPOINT` | External logging service URL | ❌ | - |
| `LOGGING_API_KEY` | Logging service API key | ❌ | - |

#### Healthcare Integration Variables
| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `NEXT_PUBLIC_JITSI_DOMAIN` | Jitsi domain for telehealth | ❌ | `meet.jit.si` |
| `MATCHING_ALGORITHM_THRESHOLD` | Patient matching threshold | ❌ | `0.8` |
| `PAYMENT_GATEWAY_PROVIDER` | Payment provider | ❌ | `razorpay` |
| `DEFAULT_CURRENCY` | Default currency | ❌ | `INR` |
| `CURRENCY_SYMBOL` | Currency symbol | ❌ | `₹` |
| `TAX_ENABLED` | Enable tax calculations | ❌ | `false` |
| `TAX_RATE` | Tax rate (decimal) | ❌ | `0` |

#### Razorpay Configuration (if using Razorpay)
| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Razorpay public key | ❌ |
| `RAZORPAY_API_KEY` | Razorpay API key | ❌ |
| `RAZORPAY_SECRET_KEY` | Razorpay secret key | ❌ |
| `RAZORPAY_TEST_MODE` | Enable test mode | ❌ |

### 3. Configuration Validation

Validate your configuration before deployment:

```bash
npm run validate-config
```

## 🚀 Deployment Methods

### Method 1: Platform Deployment (Recommended)

Deploy as part of the HealthAI Platform using turbo:

```bash
# From platform root
npm run build --filter=tenant-portal
npm run deploy --filter=tenant-portal
```

#### Platform Integration Benefits
- Shared dependency management
- Unified build process
- Consistent deployment pipeline
- Integrated monitoring and logging
- Automatic health checks

### Method 2: Standalone Deployment

Deploy the tenant portal independently:

```bash
# Navigate to tenant app
cd apps/tenant

# Validate configuration
npm run validate-config

# Build the application
npm run build

# Run deployment script
./deploy.sh
```

### Method 3: Docker Deployment

#### Single Container

```bash
# Build the image (from platform root)
docker build -f apps/tenant/Dockerfile -t healthai/tenant-portal .

# Run the container
docker run -p 3001:3001 \
  --env-file apps/tenant/.env \
  --name tenant-portal \
  healthai/tenant-portal
```

#### Docker Compose (Recommended for Production)

```bash
# Use the platform compose file
docker-compose -f docker-compose.tenant.yml up -d

# Or with custom configuration
docker-compose -f docker-compose.tenant.yml \
  --env-file apps/tenant/.env.production up -d
```

#### Docker Health Checks

The Docker container includes built-in health checks:

```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1
```

## 🔒 Production Deployment

### 1. Security Checklist

#### Authentication & Authorization
- [ ] Change all default secrets and keys
- [ ] Verify AUTH_GATEWAY_URL is secure and accessible
- [ ] Ensure SESSION_SECRET is cryptographically secure (32+ characters)
- [ ] Validate SUPER_ADMIN_API_KEY is properly secured
- [ ] Configure proper CORS settings for production domains

#### Infrastructure Security
- [ ] Use HTTPS with valid SSL certificates
- [ ] Configure firewall rules (allow only necessary ports)
- [ ] Set up VPN or private networking for database access
- [ ] Enable database SSL connections
- [ ] Configure Redis AUTH if using Redis

#### Application Security
- [ ] Verify DATABASE_ENCRYPTION_KEY is production-grade
- [ ] Enable security headers (HSTS, CSP, etc.)
- [ ] Configure rate limiting for API endpoints
- [ ] Set up monitoring and alerting for security events
- [ ] Enable audit logging for sensitive operations

### 2. Performance Optimization

#### Database Optimization
- [ ] Configure database connection pooling
- [ ] Set up read replicas for heavy read workloads
- [ ] Enable query performance monitoring
- [ ] Configure database backup and recovery
- [ ] Optimize database indexes for common queries

#### Application Performance
- [ ] Enable compression (gzip/brotli)
- [ ] Configure CDN for static assets
- [ ] Set up Redis for session storage and caching
- [ ] Configure caching headers for static resources
- [ ] Enable performance monitoring and alerting

#### Infrastructure Performance
- [ ] Configure load balancer with health checks
- [ ] Set up auto-scaling based on metrics
- [ ] Monitor application metrics (CPU, memory, disk)
- [ ] Configure log rotation and retention
- [ ] Set up performance dashboards

### 3. High Availability Setup

#### Multi-Instance Deployment
- [ ] Deploy multiple instances behind load balancer
- [ ] Configure session affinity or shared session storage
- [ ] Set up automated deployment and rollback procedures
- [ ] Configure blue-green or rolling deployments
- [ ] Test failover scenarios

#### Database High Availability
- [ ] Set up database replication (master-slave or master-master)
- [ ] Configure automatic failover for database
- [ ] Set up database backup and point-in-time recovery
- [ ] Test database disaster recovery procedures
- [ ] Monitor database performance and health

#### Service Dependencies
- [ ] Configure Redis clustering for high availability
- [ ] Set up monitoring for all external dependencies
- [ ] Implement circuit breakers for external services
- [ ] Configure graceful degradation for service failures
- [ ] Set up automated health checks and alerting

## 📊 Monitoring and Health Checks

### Comprehensive Health Check Endpoint

The application provides a comprehensive health check endpoint with performance metrics:

```
GET /api/health
```

#### Response Structure
```json
{
  "timestamp": "2024-01-10T23:00:00.000Z",
  "status": "healthy",
  "version": "1.0.0",
  "environment": "production",
  "uptime": 3600,
  "performance": {
    "activeRequests": 5,
    "averageResponseTime": 150,
    "slowQueries": 0,
    "memoryUsage": {
      "heapUsed": 104857600,
      "heapTotal": 134217728,
      "external": 8388608,
      "rss": 167772160
    }
  },
  "memory": {
    "formatted": {
      "heapUsed": "100MB",
      "heapTotal": "128MB",
      "external": "8MB",
      "rss": "160MB"
    }
  },
  "checks": {
    "configuration": true,
    "database": true,
    "redis": true,
    "auth": true,
    "performance": true
  },
  "databaseResponseTime": "25ms",
  "authGatewayResponseTime": "45ms",
  "responseTime": "150ms"
}
```

#### Health Check Integration

**Kubernetes Liveness/Readiness Probes**
```yaml
livenessProbe:
  httpGet:
    path: /api/health
    port: 3001
  initialDelaySeconds: 60
  periodSeconds: 30
  timeoutSeconds: 10
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /api/health
    port: 3001
  initialDelaySeconds: 30
  periodSeconds: 10
  timeoutSeconds: 5
  failureThreshold: 2
```

**Docker Health Checks**
```dockerfile
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1
```

**Load Balancer Health Checks**
- Configure your load balancer to use `/api/health` endpoint
- Set appropriate timeout and retry values
- Monitor for HTTP 200 status code

### Performance Monitoring Integration

#### Built-in Performance Tracking
- Request/response time monitoring
- Database query performance tracking
- Memory usage monitoring
- Slow query detection and alerting
- Error rate tracking and recovery

#### External Monitoring Services

**Prometheus Integration**
```yaml
# Add to your prometheus.yml
- job_name: 'tenant-portal'
  static_configs:
    - targets: ['tenant-portal:3001']
  metrics_path: '/api/health'
  scrape_interval: 30s
```

**DataDog Integration**
```bash
# Environment variables for DataDog
MONITORING_ENDPOINT=https://api.datadoghq.com/api/v1/series
MONITORING_API_KEY=your-datadog-api-key
```

**Custom Monitoring Service**
```bash
# Environment variables for custom monitoring
MONITORING_ENDPOINT=https://your-monitoring-service.com/api/metrics
MONITORING_API_KEY=your-monitoring-api-key
LOGGING_ENDPOINT=https://your-logging-service.com/api/logs
LOGGING_API_KEY=your-logging-api-key
```

### Performance Metrics Dashboard

#### Key Metrics to Monitor
1. **Application Performance**
   - Response time (95th percentile)
   - Request throughput (requests/second)
   - Error rate (percentage)
   - Active concurrent requests

2. **Database Performance**
   - Query execution time
   - Slow query count
   - Connection pool usage
   - Database response time

3. **System Resources**
   - Memory usage (heap and RSS)
   - CPU utilization
   - Disk I/O
   - Network throughput

4. **Business Metrics**
   - User session duration
   - Feature usage patterns
   - Healthcare workflow completion rates
   - Patient registration success rate

#### Alerting Thresholds
- Response time > 5 seconds
- Memory usage > 500MB
- Error rate > 5%
- Slow queries > 10 per minute
- Database connection failures
- Auth gateway connectivity issues

## Troubleshooting

### Common Issues

1. **Configuration Validation Fails**
   ```bash
   npm run validate-config
   ```
   Check the error messages and update your `.env` file accordingly.

2. **Database Connection Issues**
   - Verify database URL format
   - Check network connectivity
   - Ensure database exists and migrations are applied

3. **Auth Gateway Connection Issues**
   - Verify auth gateway is running
   - Check network connectivity
   - Validate auth gateway URL

4. **Build Failures**
   ```bash
   # Clean build cache
   npm run clean
   
   # Regenerate Prisma client
   npm run db:generate
   
   # Rebuild
   npm run build
   ```

### Logs and Debugging

- Application logs: Check console output or log files
- Database logs: Check PostgreSQL logs
- Auth gateway logs: Check auth service logs
- Network issues: Use `curl` or `wget` to test connectivity

## Rollback Procedures

### Quick Rollback

1. Stop the current deployment
2. Restore previous version
3. Restart services
4. Verify health checks

### Database Rollback

If database migrations need to be rolled back:

```bash
# Navigate to database package
cd packages/database

# Rollback migrations
npx prisma migrate reset

# Apply previous migrations
npx prisma migrate deploy
```

## Support

For deployment issues:
1. Check this deployment guide
2. Review application logs
3. Run configuration validation
4. Check health endpoint status
5. Contact platform team if issues persist

## Environment-Specific Notes

### Development
- Uses local database and Redis
- Hot reloading enabled
- Debug logging enabled
- HTTPS not required

### Staging
- Mirrors production configuration
- Uses staging databases
- SSL certificates required
- Monitoring enabled

### Production
- High availability setup
- SSL certificates required
- Comprehensive monitoring
- Automated backups
- Security hardening applied