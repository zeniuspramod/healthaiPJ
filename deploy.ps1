# ============================================
# HealthAI Platform - Windows Deployment Script
# ============================================

Write-Host "🚀 HealthAI Platform Deployment Script" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists
if (-not (Test-Path .env)) {
    Write-Host "❌ Error: .env file not found" -ForegroundColor Red
    Write-Host "Please create a .env file with required environment variables"
    Write-Host "See DEPLOYMENT_GUIDE.md for details"
    exit 1
}

Write-Host "✅ Environment file found" -ForegroundColor Green

# Check Node.js version
$nodeVersion = (node -v).Substring(1).Split('.')[0]
if ([int]$nodeVersion -lt 18) {
    Write-Host "❌ Error: Node.js 18 or higher required" -ForegroundColor Red
    Write-Host "Current version: $(node -v)"
    exit 1
}

Write-Host "✅ Node.js version check passed" -ForegroundColor Green

# Install dependencies
Write-Host ""
Write-Host "📦 Installing dependencies..." -ForegroundColor Yellow
npm install
Write-Host "✅ Dependencies installed" -ForegroundColor Green

# Generate Prisma clients
Write-Host ""
Write-Host "🔧 Generating Prisma clients..." -ForegroundColor Yellow
Set-Location packages\database
npm run generate
Set-Location ..\..
Write-Host "✅ Prisma clients generated" -ForegroundColor Green

# Run database migrations
Write-Host ""
$runMigrations = Read-Host "Do you want to run database migrations? (y/n)"
if ($runMigrations -eq 'y' -or $runMigrations -eq 'Y') {
    Write-Host "🗄️  Running database migrations..." -ForegroundColor Yellow
    Set-Location packages\database
    npm run migrate:deploy
    Set-Location ..\..
    Write-Host "✅ Database migrations completed" -ForegroundColor Green
} else {
    Write-Host "⚠️  Skipped database migrations" -ForegroundColor Yellow
}

# Build the platform
Write-Host ""
Write-Host "🏗️  Building the platform..." -ForegroundColor Yellow
npm run build
Write-Host "✅ Build completed" -ForegroundColor Green

# Ask deployment method
Write-Host ""
Write-Host "📋 Select deployment method:" -ForegroundColor Cyan
Write-Host "1) PM2 (Process Manager)"
Write-Host "2) Docker Compose"
Write-Host "3) Manual (just build, don't deploy)"
$deployMethod = Read-Host "Enter choice (1-3)"

switch ($deployMethod) {
    "1" {
        Write-Host ""
        Write-Host "🚀 Deploying with PM2..." -ForegroundColor Yellow
        
        # Check if PM2 is installed
        $pm2Installed = Get-Command pm2 -ErrorAction SilentlyContinue
        if (-not $pm2Installed) {
            Write-Host "Installing PM2..." -ForegroundColor Yellow
            npm install -g pm2
        }
        
        # Create ecosystem file if it doesn't exist
        if (-not (Test-Path ecosystem.config.js)) {
            Write-Host "Creating PM2 ecosystem file..." -ForegroundColor Yellow
            @"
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
"@ | Out-File -FilePath ecosystem.config.js -Encoding UTF8
        }
        
        # Start services with PM2
        pm2 start ecosystem.config.js
        pm2 save
        
        Write-Host "✅ Services started with PM2" -ForegroundColor Green
        Write-Host ""
        Write-Host "View status: pm2 status"
        Write-Host "View logs: pm2 logs"
        Write-Host "Restart all: pm2 restart all"
    }
    
    "2" {
        Write-Host ""
        Write-Host "🐳 Deploying with Docker Compose..." -ForegroundColor Yellow
        
        # Check if Docker is installed
        $dockerInstalled = Get-Command docker -ErrorAction SilentlyContinue
        if (-not $dockerInstalled) {
            Write-Host "❌ Error: Docker not found" -ForegroundColor Red
            Write-Host "Please install Docker Desktop first"
            exit 1
        }
        
        # Check if docker-compose.yml exists
        if (-not (Test-Path docker-compose.yml)) {
            Write-Host "❌ Error: docker-compose.yml not found" -ForegroundColor Red
            Write-Host "Please create a docker-compose.yml file"
            exit 1
        }
        
        # Build and start containers
        docker-compose up -d --build
        
        Write-Host "✅ Services started with Docker Compose" -ForegroundColor Green
        Write-Host ""
        Write-Host "View status: docker-compose ps"
        Write-Host "View logs: docker-compose logs -f"
        Write-Host "Stop all: docker-compose down"
    }
    
    "3" {
        Write-Host ""
        Write-Host "✅ Build completed. Ready for manual deployment" -ForegroundColor Green
        Write-Host ""
        Write-Host "To start services manually, open separate PowerShell windows:"
        Write-Host "  cd apps\auth-gateway; npm start"
        Write-Host "  cd apps\super-admin; npm start"
        Write-Host "  cd apps\diagnostic-center; npm start"
        Write-Host "  cd apps\tenant; npm start"
        Write-Host "  cd apps\patient; npm start"
    }
    
    default {
        Write-Host "❌ Invalid choice" -ForegroundColor Red
        exit 1
    }
}

# Health check
Write-Host ""
Write-Host "🏥 Waiting for services to start..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "🔍 Checking service health..." -ForegroundColor Yellow

$services = @(
    @{Name="Auth Gateway"; Url="http://localhost:3004/api/health"},
    @{Name="Super Admin"; Url="http://localhost:3000/api/health"},
    @{Name="Diagnostic Center"; Url="http://localhost:3002/api/health"},
    @{Name="Tenant Portal"; Url="http://localhost:3001/api/health"},
    @{Name="Patient Portal"; Url="http://localhost:3003/api/health"}
)

foreach ($service in $services) {
    try {
        $response = Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host "✅ $($service.Name) is healthy" -ForegroundColor Green
        }
    } catch {
        Write-Host "⚠️  $($service.Name) health check failed (may still be starting)" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "🎉 Deployment Complete!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Portal URLs:"
Write-Host "  Auth Gateway:       http://localhost:3004"
Write-Host "  Super Admin:        http://localhost:3000"
Write-Host "  Diagnostic Center:  http://localhost:3002"
Write-Host "  Tenant Portal:      http://localhost:3001"
Write-Host "  Patient Portal:     http://localhost:3003"
Write-Host ""
Write-Host "Next steps:"
Write-Host "  1. Configure your reverse proxy (IIS/Nginx)"
Write-Host "  2. Set up SSL certificates"
Write-Host "  3. Configure your domain names"
Write-Host "  4. Set up monitoring and backups"
Write-Host ""
Write-Host "See DEPLOYMENT_GUIDE.md for detailed instructions"
