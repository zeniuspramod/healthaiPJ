# Super Admin Portal - Database Setup Script (PowerShell)
# This script sets up the database and seeds initial data

$ErrorActionPreference = "Stop"

Write-Host "🚀 Super Admin Portal - Database Setup" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Check if .env file exists
if (-not (Test-Path .env)) {
    Write-Host "❌ Error: .env file not found!" -ForegroundColor Red
    Write-Host "Please create a .env file with DATABASE_URL" -ForegroundColor Yellow
    exit 1
}

# Check if DATABASE_URL is set
$envContent = Get-Content .env -Raw
if ($envContent -notmatch "DATABASE_URL") {
    Write-Host "❌ Error: DATABASE_URL not found in .env file!" -ForegroundColor Red
    exit 1
}

Write-Host "✅ Environment file found" -ForegroundColor Green
Write-Host ""

# Install dependencies
Write-Host "📦 Installing dependencies..." -ForegroundColor Cyan
npm install
Write-Host ""

# Generate Prisma Client
Write-Host "🔧 Generating Prisma Client..." -ForegroundColor Cyan
npx prisma generate
Write-Host ""

# Run migrations
Write-Host "🗄️  Running database migrations..." -ForegroundColor Cyan
npx prisma migrate dev --name init
Write-Host ""

# Run seed
Write-Host "🌱 Seeding database..." -ForegroundColor Cyan
npm run db:seed
Write-Host ""

Write-Host "✅ Database setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "📝 Super Admin Credentials:" -ForegroundColor Yellow
Write-Host "   Email: admin@healthai.com"
Write-Host "   Password: SuperAdmin123!"
Write-Host ""
Write-Host "⚠️  Please change the password after first login!" -ForegroundColor Yellow
Write-Host ""
Write-Host "🎉 You can now start the development server with: npm run dev" -ForegroundColor Green
