#!/bin/bash

# ============================================
# HealthAI Platform - Quick Deployment Script
# ============================================

set -e

echo "🚀 HealthAI Platform Deployment Script"
echo "======================================"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${RED}❌ Error: .env file not found${NC}"
    echo "Please create a .env file with required environment variables"
    echo "See DEPLOYMENT_GUIDE.md for details"
    exit 1
fi

echo -e "${GREEN}✅ Environment file found${NC}"

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${RED}❌ Error: Node.js 18 or higher required${NC}"
    echo "Current version: $(node -v)"
    exit 1
fi

echo -e "${GREEN}✅ Node.js version check passed${NC}"

# Check if PostgreSQL is accessible
echo ""
echo "🔍 Checking database connectivity..."
if command -v psql &> /dev/null; then
    echo -e "${GREEN}✅ PostgreSQL client found${NC}"
else
    echo -e "${YELLOW}⚠️  PostgreSQL client not found (optional)${NC}"
fi

# Check if Redis is accessible
echo ""
echo "🔍 Checking Redis connectivity..."
if command -v redis-cli &> /dev/null; then
    echo -e "${GREEN}✅ Redis client found${NC}"
else
    echo -e "${YELLOW}⚠️  Redis client not found (optional)${NC}"
fi

# Install dependencies
echo ""
echo "📦 Installing dependencies..."
npm install
echo -e "${GREEN}✅ Dependencies installed${NC}"

# Generate Prisma clients
echo ""
echo "🔧 Generating Prisma clients..."
cd packages/database
npm run generate
cd ../..
echo -e "${GREEN}✅ Prisma clients generated${NC}"

# Run database migrations
echo ""
echo "🗄️  Running database migrations..."
read -p "Do you want to run database migrations? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    cd packages/database
    npm run migrate:deploy
    cd ../..
    echo -e "${GREEN}✅ Database migrations completed${NC}"
else
    echo -e "${YELLOW}⚠️  Skipped database migrations${NC}"
fi

# Build the platform
echo ""
echo "🏗️  Building the platform..."
npm run build
echo -e "${GREEN}✅ Build completed${NC}"

# Ask deployment method
echo ""
echo "📋 Select deployment method:"
echo "1) PM2 (Process Manager)"
echo "2) Docker Compose"
echo "3) Manual (just build, don't deploy)"
read -p "Enter choice (1-3): " DEPLOY_METHOD

case $DEPLOY_METHOD in
    1)
        echo ""
        echo "🚀 Deploying with PM2..."
        
        # Check if PM2 is installed
        if ! command -v pm2 &> /dev/null; then
            echo "Installing PM2..."
            npm install -g pm2
        fi
        
        # Create ecosystem file if it doesn't exist
        if [ ! -f ecosystem.config.js ]; then
            echo "Creating PM2 ecosystem file..."
            cat > ecosystem.config.js << 'EOF'
module.exports = {
  apps: [
    {
      name: 'auth-gateway',
      cwd: './apps/auth-gateway',
      script: 'npm',
      args: 'start',
      env: {
        PORT: 3004,
        NODE_ENV: 'production'
      }
    },
    {
      name: 'super-admin',
      cwd: './apps/super-admin',
      script: 'npm',
      args: 'start',
      env: {
        PORT: 3000,
        NODE_ENV: 'production'
      }
    },
    {
      name: 'diagnostic-center',
      cwd: './apps/diagnostic-center',
      script: 'npm',
      args: 'start',
      env: {
        PORT: 3002,
        NODE_ENV: 'production'
      }
    },
    {
      name: 'tenant-portal',
      cwd: './apps/tenant',
      script: 'npm',
      args: 'start',
      env: {
        PORT: 3001,
        NODE_ENV: 'production'
      }
    },
    {
      name: 'patient-portal',
      cwd: './apps/patient',
      script: 'npm',
      args: 'start',
      env: {
        PORT: 3003,
        NODE_ENV: 'production'
      }
    }
  ]
};
EOF
        fi
        
        # Start services with PM2
        pm2 start ecosystem.config.js
        pm2 save
        
        echo -e "${GREEN}✅ Services started with PM2${NC}"
        echo ""
        echo "View status: pm2 status"
        echo "View logs: pm2 logs"
        echo "Restart all: pm2 restart all"
        ;;
        
    2)
        echo ""
        echo "🐳 Deploying with Docker Compose..."
        
        # Check if Docker is installed
        if ! command -v docker &> /dev/null; then
            echo -e "${RED}❌ Error: Docker not found${NC}"
            echo "Please install Docker first"
            exit 1
        fi
        
        # Check if docker-compose.yml exists
        if [ ! -f docker-compose.yml ]; then
            echo -e "${RED}❌ Error: docker-compose.yml not found${NC}"
            echo "Please create a docker-compose.yml file"
            exit 1
        fi
        
        # Build and start containers
        docker-compose up -d --build
        
        echo -e "${GREEN}✅ Services started with Docker Compose${NC}"
        echo ""
        echo "View status: docker-compose ps"
        echo "View logs: docker-compose logs -f"
        echo "Stop all: docker-compose down"
        ;;
        
    3)
        echo ""
        echo -e "${GREEN}✅ Build completed. Ready for manual deployment${NC}"
        echo ""
        echo "To start services manually:"
        echo "  cd apps/auth-gateway && npm start &"
        echo "  cd apps/super-admin && npm start &"
        echo "  cd apps/diagnostic-center && npm start &"
        echo "  cd apps/tenant && npm start &"
        echo "  cd apps/patient && npm start &"
        ;;
        
    *)
        echo -e "${RED}❌ Invalid choice${NC}"
        exit 1
        ;;
esac

# Health check
echo ""
echo "🏥 Waiting for services to start..."
sleep 10

echo ""
echo "🔍 Checking service health..."

SERVICES=(
    "Auth Gateway:http://localhost:3004/api/health"
    "Super Admin:http://localhost:3000/api/health"
    "Diagnostic Center:http://localhost:3002/api/health"
    "Tenant Portal:http://localhost:3001/api/health"
    "Patient Portal:http://localhost:3003/api/health"
)

for service in "${SERVICES[@]}"; do
    name="${service%%:*}"
    url="${service##*:}"
    
    if curl -f -s "$url" > /dev/null 2>&1; then
        echo -e "${GREEN}✅ $name is healthy${NC}"
    else
        echo -e "${YELLOW}⚠️  $name health check failed (may still be starting)${NC}"
    fi
done

echo ""
echo "======================================"
echo -e "${GREEN}🎉 Deployment Complete!${NC}"
echo "======================================"
echo ""
echo "Portal URLs:"
echo "  Auth Gateway:       http://localhost:3004"
echo "  Super Admin:        http://localhost:3000"
echo "  Diagnostic Center:  http://localhost:3002"
echo "  Tenant Portal:      http://localhost:3001"
echo "  Patient Portal:     http://localhost:3003"
echo ""
echo "Next steps:"
echo "  1. Configure your reverse proxy (Nginx/Apache)"
echo "  2. Set up SSL certificates"
echo "  3. Configure your domain names"
echo "  4. Set up monitoring and backups"
echo ""
echo "See DEPLOYMENT_GUIDE.md for detailed instructions"
