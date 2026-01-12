#!/bin/bash

# ============================================
# HEALTHAI PLATFORM - TENANT PORTAL DEPLOYMENT
# Platform-compatible deployment script
# ============================================

set -e  # Exit on any error

echo "🚀 Starting HealthAI Platform Tenant Portal deployment..."

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PLATFORM_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
APP_NAME="tenant-portal"
NODE_ENV="${NODE_ENV:-production}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging functions
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Check if running from platform root
if [[ ! -f "$PLATFORM_ROOT/turbo.json" ]]; then
    log_error "This script must be run from the HealthAI Platform root directory"
    log_info "Current directory: $(pwd)"
    log_info "Expected platform root: $PLATFORM_ROOT"
    exit 1
fi

cd "$PLATFORM_ROOT"

# 1. Validate environment configuration
log_info "Validating environment configuration..."
if ! npm run --prefix apps/tenant validate-config; then
    log_error "Environment configuration validation failed"
    log_info "Please check your .env file and ensure all required variables are set"
    exit 1
fi
log_success "Environment configuration validated"

# 2. Install dependencies
log_info "Installing dependencies..."
npm ci --only=production
log_success "Dependencies installed"

# 3. Generate Prisma clients
log_info "Generating Prisma clients..."
npm run db:generate
log_success "Prisma clients generated"

# 4. Run database migrations (if needed)
if [[ "${RUN_MIGRATIONS:-true}" == "true" ]]; then
    log_info "Running database migrations..."
    cd packages/database
    npx prisma migrate deploy
    cd "$PLATFORM_ROOT"
    log_success "Database migrations completed"
else
    log_warning "Skipping database migrations (RUN_MIGRATIONS=false)"
fi

# 5. Build the application using turbo
log_info "Building tenant portal application..."
npx turbo build --filter=tenant-portal
log_success "Application built successfully"

# 6. Run tests (if enabled)
if [[ "${RUN_TESTS:-false}" == "true" ]]; then
    log_info "Running tests..."
    npx turbo test:run --filter=tenant-portal
    log_success "Tests passed"
else
    log_warning "Skipping tests (RUN_TESTS=false)"
fi

# 7. Start the application (if not in CI)
if [[ "${CI:-false}" != "true" ]]; then
    log_info "Starting tenant portal application..."
    cd apps/tenant
    
    # Check if PM2 is available for production process management
    if command -v pm2 &> /dev/null && [[ "$NODE_ENV" == "production" ]]; then
        log_info "Starting with PM2 process manager..."
        pm2 start npm --name "$APP_NAME" -- start
        pm2 save
        log_success "Application started with PM2"
    else
        log_info "Starting with npm..."
        npm start
    fi
else
    log_success "Deployment completed (CI mode - not starting application)"
fi

log_success "🎉 Tenant Portal deployment completed successfully!"

# Display deployment information
echo ""
echo "📋 Deployment Summary:"
echo "   Application: $APP_NAME"
echo "   Environment: $NODE_ENV"
echo "   Platform Root: $PLATFORM_ROOT"
echo "   Port: ${PORT:-3001}"
echo ""

if [[ "$NODE_ENV" == "production" ]]; then
    echo "🔧 Production Notes:"
    echo "   - Ensure reverse proxy is configured"
    echo "   - Monitor application logs"
    echo "   - Set up health checks"
    echo "   - Configure SSL certificates"
    echo ""
fi

echo "🌐 Access URLs:"
echo "   Tenant Portal: http://localhost:${PORT:-3001}"
echo "   Health Check: http://localhost:${PORT:-3001}/api/health"
echo ""