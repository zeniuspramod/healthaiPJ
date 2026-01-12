#!/bin/bash

# Staging Migration Execution Script
# This script runs the staging migration with proper environment setup

set -e

echo "🚀 Starting Staging Migration Process"
echo "===================================="

# Check if we're in the correct directory
if [ ! -f "package.json" ]; then
    echo "❌ Error: Must be run from the tenant app directory"
    exit 1
fi

# Check if staging environment is set up
if [ "$NODE_ENV" = "production" ]; then
    echo "❌ Error: Cannot run staging migration in production environment"
    exit 1
fi

# Set staging environment if not set
export NODE_ENV=${NODE_ENV:-staging}

echo "📋 Environment: $NODE_ENV"
echo "📋 Database URL: ${DATABASE_URL:-'Not set'}"
echo "📋 Management DB URL: ${MANAGEMENT_DATABASE_URL:-'Not set'}"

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

# Run the staging migration
echo "🔄 Executing staging migration..."
npx tsx scripts/staging-migration.ts

echo "✅ Staging migration completed"
echo "📄 Check staging-migration-report.json and staging-migration-report.md for results"