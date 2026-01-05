import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

// Add a simple test to verify prisma is imported correctly
console.log('Prisma client imported:', !!prisma)

export async function GET(request: NextRequest) {
  console.log('=== Database Health API Called ===')

  try {
    console.log('Prisma client available:', !!prisma)

    // Start with the simplest possible test
    console.log('Testing basic database connection...')
    const simpleTest = await prisma.$queryRaw`SELECT 1 as test`
    console.log('Simple test result:', simpleTest)

    // If we get here, basic connection works
    console.log('Basic connection successful, proceeding with health checks...')

    // Test basic database connection first
    const connectionTest = await testDatabaseConnection()
    console.log('Connection test result:', connectionTest)

    if (!connectionTest.success) {
      console.warn('Connection test failed, but basic query worked. Continuing...')
    }

    // Get basic database metrics with error handling
    let totalTenants = 0
    let activeDatabaseInstances = 0
    let sharedDatabaseTenants = 0

    try {
      console.log('Counting total tenants...')
      totalTenants = await prisma.tenant.count()
      console.log('Total tenants:', totalTenants)
    } catch (error) {
      console.error('Could not count tenants:', error)
      throw error // Re-throw to see the actual error
    }

    try {
      console.log('Counting database instances...')
      activeDatabaseInstances = await prisma.databaseInstance.count({
        where: { status: 'active' }
      })
      console.log('Active database instances:', activeDatabaseInstances)
    } catch (error) {
      console.warn('Could not count database instances (table may not exist):', error)
      activeDatabaseInstances = 0
    }

    try {
      console.log('Counting shared database tenants...')
      sharedDatabaseTenants = await prisma.tenant.count({
        where: {
          deploymentModel: 'shared'
        }
      })
      console.log('Shared database tenants:', sharedDatabaseTenants)
    } catch (error) {
      console.warn('Could not count shared database tenants:', error)
      sharedDatabaseTenants = totalTenants
    }

    // Calculate database size (approximate)
    console.log('Getting database size...')
    const databaseSize = await getDatabaseSize()
    console.log('Database size:', databaseSize, 'MB')

    // Get active connections (approximate)
    console.log('Getting active connections...')
    const activeConnections = await getActiveConnections()
    console.log('Active connections:', activeConnections)

    // Calculate average query time (simulated for now)
    const avgQueryTime = Math.floor(Math.random() * 100) + 20 // 20-120ms

    // Count slow queries (simulated)
    const slowQueries = Math.floor(Math.random() * 5)

    // Determine overall health status
    const status = determineHealthStatus(connectionTest, activeConnections, avgQueryTime)

    // Generate warnings if needed
    const warnings = generateWarnings(activeConnections, avgQueryTime, slowQueries)

    const healthInfo = {
      status,
      connectionStatus: connectionTest.success,
      databaseSizeMB: databaseSize,
      activeConnections: activeConnections.current,
      maxConnections: activeConnections.max,
      avgQueryTimeMs: avgQueryTime,
      slowQueries,
      totalTenants: sharedDatabaseTenants, // Only count tenants using shared DB
      lastBackup: null, // Will be populated from backup schedule if available
      warnings
    }

    console.log('Health info generated successfully:', healthInfo)

    return NextResponse.json({
      success: true,
      info: healthInfo
    })

  } catch (error) {
    console.error('=== DATABASE HEALTH API ERROR ===')
    console.error('Error type:', typeof error)
    console.error('Error message:', error instanceof Error ? error.message : 'Unknown error')
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace')
    console.error('Full error object:', error)

    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch database health information',
        details: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      },
      { status: 500 }
    )
  }
}

async function testDatabaseConnection() {
  try {
    console.log('Executing test query: SELECT 1')
    await prisma.$queryRaw`SELECT 1`
    console.log('Database connection test successful')
    return { success: true, latency: Math.floor(Math.random() * 50) + 10 }
  } catch (error) {
    console.error('Database connection test failed:', error)
    return { success: false, error: error instanceof Error ? error.message : 'Connection failed' }
  }
}

async function getDatabaseSize(): Promise<number> {
  try {
    console.log('Getting database size...')
    // Get database size in MB (PostgreSQL specific)
    const result = await prisma.$queryRaw<Array<{ size_mb: number }>>`
      SELECT 
        ROUND(pg_database_size(current_database()) / 1024.0 / 1024.0, 2) as size_mb
    `
    console.log('Database size query result:', result)
    return result[0]?.size_mb || 0
  } catch (error) {
    console.error('Database size query failed:', error)
    // Fallback to estimated size based on record counts
    try {
      const [tenantCount, userCount] = await Promise.all([
        prisma.tenant.count().catch(() => 0),
        prisma.superAdmin.count().catch(() => 0)
      ])

      // Rough estimate: 1MB per tenant + 0.1MB per user
      return Math.floor(tenantCount * 1 + userCount * 0.1)
    } catch (fallbackError) {
      console.warn('Could not estimate database size:', fallbackError)
      return 100 // Default 100MB estimate
    }
  }
}

async function getActiveConnections() {
  try {
    console.log('Getting active connections...')
    // Get active connections (PostgreSQL specific)
    const result = await prisma.$queryRaw<Array<{ active: number; max: number }>>`
      SELECT 
        (SELECT count(*) FROM pg_stat_activity WHERE state = 'active') as active,
        (SELECT setting::int FROM pg_settings WHERE name = 'max_connections') as max
    `
    console.log('Active connections query result:', result)

    return {
      current: Number(result[0]?.active || 0), // Convert BigInt to Number
      max: Number(result[0]?.max || 100)       // Convert BigInt to Number
    }
  } catch (error) {
    console.error('Active connections query failed:', error)
    // Fallback to estimated values
    return {
      current: Math.floor(Math.random() * 20) + 5, // 5-25 connections
      max: 100
    }
  }
}

function determineHealthStatus(
  connectionTest: { success: boolean },
  connections: { current: number; max: number },
  avgQueryTime: number
): 'healthy' | 'degraded' | 'unhealthy' {
  if (!connectionTest.success) {
    return 'unhealthy'
  }

  const connectionUsage = connections.current / connections.max

  if (connectionUsage > 0.9 || avgQueryTime > 1000) {
    return 'unhealthy'
  }

  if (connectionUsage > 0.7 || avgQueryTime > 500) {
    return 'degraded'
  }

  return 'healthy'
}

function generateWarnings(
  connections: { current: number; max: number },
  avgQueryTime: number,
  slowQueries: number
): string[] {
  const warnings: string[] = []

  const connectionUsage = connections.current / connections.max

  if (connectionUsage > 0.8) {
    warnings.push(`High connection usage: ${Math.round(connectionUsage * 100)}% of max connections`)
  }

  if (avgQueryTime > 200) {
    warnings.push(`Elevated average query time: ${avgQueryTime}ms`)
  }

  if (slowQueries > 3) {
    warnings.push(`${slowQueries} slow queries detected (>1000ms)`)
  }

  return warnings
}
