# HealthAI Platform - Deployment Checklist

## Pre-Deployment

### Infrastructure Setup

- [ ] Server/VM provisioned (min 4 CPU, 8GB RAM, 50GB storage)
- [ ] PostgreSQL 15+ installed and running
- [ ] Redis 7+ installed and running
- [ ] Node.js 18+ installed
- [ ] Domain names configured (DNS A records)
- [ ] SSL certificates obtained (Let's Encrypt or commercial)

### Database Setup

- [ ] Created `healthai_super_admin` database
- [ ] Created `healthai_tenant_patient` database
- [ ] Created `healthai_diagnostic` database
- [ ] Database user created with proper permissions
- [ ] Database accessible from application server

### Environment Configuration

- [ ] `.env` file created from `.env.example`
- [ ] `MANAGEMENT_DATABASE_URL` configured
- [ ] `APPLICATION_DATABASE_URL` configured
- [ ] `DIAGNOSTIC_DATABASE_URL` configured
- [ ] `DATABASE_ENCRYPTION_KEY` generated (32-byte base64)
- [ ] `SESSION_SECRET` generated (32+ characters)
- [ ] `NEXTAUTH_SECRET` generated
- [ ] `AUTH_GATEWAY_URL` configured
- [ ] `SUPER_ADMIN_API_KEY` generated
- [ ] `REDIS_HOST` and `REDIS_PASSWORD` configured
- [ ] All portal URLs configured

## Deployment

### Code Preparation

- [ ] Latest code pulled from repository
- [ ] Dependencies installed (`npm install`)
- [ ] Prisma clients generated (`npm run db:generate`)
- [ ] Database migrations run (`npm run migrate:deploy`)
- [ ] Platform built successfully (`npm run build`)
- [ ] Build artifacts verified (`.next` directories exist)

### Service Deployment

- [ ] Deployment method chosen (PM2/Docker/Manual)
- [ ] Services started successfully
- [ ] All 5 portals running:
  - [ ] Auth Gateway (port 3004)
  - [ ] Super Admin (port 3000)
  - [ ] Diagnostic Center (port 3002)
  - [ ] Tenant Portal (port 3001)
  - [ ] Patient Portal (port 3003)

### Reverse Proxy Setup

- [ ] Nginx/Apache installed
- [ ] Virtual hosts configured for each portal
- [ ] SSL certificates installed
- [ ] HTTPS redirects configured
- [ ] Proxy headers configured correctly
- [ ] WebSocket support enabled (if needed)

## Security

### Application Security

- [ ] All default secrets changed
- [ ] Strong passwords used for databases
- [ ] API keys secured and not exposed
- [ ] CORS configured properly
- [ ] Rate limiting enabled
- [ ] Security headers configured

### Infrastructure Security

- [ ] Firewall configured (UFW/iptables)
- [ ] Only necessary ports open (80, 443, 22)
- [ ] Application ports blocked from external access
- [ ] SSH key-based authentication enabled
- [ ] Database accessible only from application server
- [ ] Redis password protected
- [ ] Fail2ban or similar intrusion prevention installed

### SSL/TLS

- [ ] Valid SSL certificates installed
- [ ] HTTPS enforced (HTTP redirects to HTTPS)
- [ ] TLS 1.2+ only
- [ ] Strong cipher suites configured
- [ ] HSTS header enabled

## Monitoring & Logging

### Health Checks

- [ ] Health check endpoints accessible
- [ ] All services returning healthy status
- [ ] Database connectivity verified
- [ ] Redis connectivity verified
- [ ] Auth gateway connectivity verified

### Monitoring Setup

- [ ] Health check monitoring configured
- [ ] Uptime monitoring enabled
- [ ] Performance monitoring configured
- [ ] Error tracking enabled
- [ ] Alert notifications configured (email/Slack)

### Logging

- [ ] Application logs configured
- [ ] Log rotation configured
- [ ] Centralized logging setup (optional)
- [ ] Log retention policy defined

## Backup & Recovery

### Backup Configuration

- [ ] Database backup script created
- [ ] Automated daily backups scheduled
- [ ] Backup retention policy defined (30 days recommended)
- [ ] Backup storage location configured
- [ ] Application code backup configured
- [ ] Environment files backed up securely

### Recovery Testing

- [ ] Database restore tested
- [ ] Application rollback procedure documented
- [ ] Disaster recovery plan created
- [ ] Recovery time objective (RTO) defined
- [ ] Recovery point objective (RPO) defined

## Performance

### Optimization

- [ ] Database indexes optimized
- [ ] Connection pooling configured
- [ ] Caching strategy implemented
- [ ] Static assets optimized
- [ ] CDN configured (optional)
- [ ] Compression enabled (gzip/brotli)

### Load Testing

- [ ] Load testing performed
- [ ] Performance benchmarks established
- [ ] Bottlenecks identified and resolved
- [ ] Auto-scaling configured (if applicable)

## Testing

### Functional Testing

- [ ] All portals accessible via HTTPS
- [ ] Login/logout working
- [ ] Cross-portal authentication working
- [ ] User registration working
- [ ] Password reset working
- [ ] MFA working (if enabled)
- [ ] Core features tested in each portal

### Integration Testing

- [ ] Database operations working
- [ ] Redis sessions working
- [ ] Email notifications working (if configured)
- [ ] Payment gateway working (if configured)
- [ ] External API integrations working

### Security Testing

- [ ] SQL injection testing
- [ ] XSS testing
- [ ] CSRF protection verified
- [ ] Authentication bypass testing
- [ ] Authorization testing
- [ ] Rate limiting tested

## Documentation

### Technical Documentation

- [ ] Deployment guide reviewed
- [ ] Architecture documented
- [ ] API documentation updated
- [ ] Environment variables documented
- [ ] Troubleshooting guide created

### Operational Documentation

- [ ] Runbook created
- [ ] Incident response plan documented
- [ ] Escalation procedures defined
- [ ] Contact information updated
- [ ] Maintenance procedures documented

## Post-Deployment

### Verification

- [ ] All health checks passing
- [ ] No errors in logs
- [ ] Performance metrics within acceptable range
- [ ] All features working as expected
- [ ] User acceptance testing completed

### Handover

- [ ] Operations team trained
- [ ] Access credentials provided securely
- [ ] Monitoring dashboards shared
- [ ] Support procedures communicated
- [ ] Escalation contacts provided

### Maintenance

- [ ] Update schedule defined
- [ ] Maintenance windows scheduled
- [ ] Backup verification scheduled
- [ ] Security patch process defined
- [ ] Performance review scheduled

## Sign-Off

### Deployment Team

- [ ] Technical Lead: ********\_******** Date: **\_\_\_**
- [ ] DevOps Engineer: ******\_\_\_\_****** Date: **\_\_\_**
- [ ] Security Officer: ******\_\_\_****** Date: **\_\_\_**
- [ ] QA Lead: **********\_\_\_********** Date: **\_\_\_**

### Stakeholders

- [ ] Product Owner: ********\_******** Date: **\_\_\_**
- [ ] Operations Manager: ****\_\_\_\_**** Date: **\_\_\_**
- [ ] Business Owner: ******\_\_\_\_****** Date: **\_\_\_**

---

## Quick Commands Reference

### Check Service Status

```bash
# PM2
pm2 status

# Systemd
systemctl status healthai-*

# Docker
docker-compose ps
```

### View Logs

```bash
# PM2
pm2 logs

# Systemd
journalctl -u healthai-* -f

# Docker
docker-compose logs -f
```

### Restart Services

```bash
# PM2
pm2 restart all

# Systemd
sudo systemctl restart healthai-*

# Docker
docker-compose restart
```

### Health Checks

```bash
curl https://auth.yourdomain.com/api/health
curl https://admin.yourdomain.com/api/health
curl https://diagnostic.yourdomain.com/api/health
curl https://tenant.yourdomain.com/api/health
curl https://patient.yourdomain.com/api/health
```

### Database Backup

```bash
pg_dump -U healthai healthai_super_admin > backup_$(date +%Y%m%d).sql
```

### View Resource Usage

```bash
# CPU and Memory
top
htop

# Disk usage
df -h

# Network
netstat -tulpn
```

---

**Deployment Date**: ******\_\_\_******
**Deployed By**: ******\_\_\_******
**Version**: ******\_\_\_******
**Environment**: Production / Staging / Development
