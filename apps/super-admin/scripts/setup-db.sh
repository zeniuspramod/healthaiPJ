#!/bin/bash

# Super Admin Portal - Database Setup Script
# This script sets up the database and seeds initial data

set -e

echo "🚀 Super Admin Portal - Database Setup"
echo "======================================"
echo ""

# Check if .env file exists
if [ ! -f .env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create a .env file with DATABASE_URL"
    exit 1
fi

# Check if DATABASE_URL is set
if ! grep -q "DATABASE_URL" .env; then
    echo "❌ Error: DATABASE_URL not found in .env file!"
    exit 1
fi

echo "✅ Environment file found"
echo ""

# Install dependencies
echo "📦 Installing dependencies..."
npm install
echo ""

# Generate Prisma Client
echo "🔧 Generating Prisma Client..."
npx prisma generate
echo ""

# Run migrations
echo "🗄️  Running database migrations..."
npx prisma migrate dev --name init
echo ""

# Run seed
echo "🌱 Seeding database..."
npm run db:seed
echo ""

echo "✅ Database setup complete!"
echo ""
echo "📝 Super Admin Credentials:"
echo "   Email: admin@healthai.com"
echo "   Password: SuperAdmin123!"
echo ""
echo "⚠️  Please change the password after first login!"
echo ""
echo "🎉 You can now start the development server with: npm run dev"
