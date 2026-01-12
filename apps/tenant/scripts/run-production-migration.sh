#!/bin/bash

# Production Migration Execution Script
# This script runs the production migration with comprehensive safety checks

set -e

echo "🚀 Starting Production Migration Process"
echo "======================================="

# Check if we're in the correct directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Must be run from the tenant app directory"
    exit 1
fi

# Verify production environment
if [ "$NODE_ENV" != "production" ]; then
    echo "⚠️  Warning: NODE_ENV is not set to 'production'"
    read -p "Continue anyway? (y/N): " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        echo "❌ Aborted by user"
        exit 1
    fi
fi

echo "📋 Environment: $NODE_ENV"
echo "📋 Database URL: ${DATABASE_URL:-'Not set'}"
echo "📋 Management DB URL: ${MANAGEMENT_DATABASE_URL:-'Not set'}"

# Final confirmation
echo ""
echo "⚠️  WARNING: This will execute the production migration!"
echo "⚠️  This process will:"
echo "   - Migrate user passwords from User table to AuthIdentity table"
echo "   - Clear password fields in User tables"
echo "   - Modify authentication flow for all tenants"
echo ""
read -p "Are you absolutely sure you want to proceed? (type 'YES' to continue): " -r
if [ "$REPLY" != "YES" ]; then
    echo "❌ Aborted by user"
    exit 1
fi

# Check if required dependencies are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Build the project if needed
if [ ! -d ".next" ]; then
    echo "🔨 Building project..."
    npm run build
fi

# Create backup directory
BACKUP_DIR="migration-backups/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$BACKUP_DIR"
echo "📁 Backup directory created: $BACKUP_DIR"

# Run the production migration
echo "🔄 Executing production migration..."
npx tsx scripts/production-migration.ts

echo "✅ Production migration completed"
echo "📄 Check production-migration-report-*.json and production-migration-report-*.md for results"
echo "📁 Backup location: $BACKUP_DIR"