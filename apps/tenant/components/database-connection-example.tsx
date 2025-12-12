/**
 * Example component demonstrating proper database connection usage
 * in the new tenant portal architecture.
 * 
 * This is a reference implementation showing how components should
 * handle database connections through the DatabaseConnectionManager.
 * 
 * NOTE: This is for documentation purposes only. Components should
 * typically use API routes rather than direct database access.
 */

"use client"

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { dbConnectionManager } from '@/lib/services/database-connection-manager'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { AlertCircle, Database, Loader2 } from 'lucide-react'

interface DatabaseConnectionExampleProps {
  // This component is for demonstration only
  showExample?: boolean
}

export function DatabaseConnectionExample({ showExample = false }: DatabaseConnectionExampleProps) {
  const { data: session } = useSession()
  const [connectionInfo, setConnectionInfo] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const testConnection = async () => {
    if (!session?.user?.tenantId) {
      setError('No tenant ID found in session')
      return
    }

    try {
      setLoading(true)
      setError(null)

      // Get database connection for the tenant
      const connection = await dbConnectionManager.getConnection(session.user.tenantId)
      
      // Test the connection
      const testResult = await dbConnectionManager.testConnection(session.user.tenantId)
      
      // Get connection statistics
      const stats = dbConnectionManager.getConnectionStats()

      setConnectionInfo({
        deploymentModel: connection.deploymentModel,
        requiresTenantFilter: connection.requiresTenantFilter,
        testResult,
        stats,
      })
    } catch (err) {
      console.error('Database connection test failed:', err)
      setError(err instanceof Error ? err.message : 'Connection test failed')
    } finally {
      setLoading(false)
    }
  }

  // Example of how to use the database connection in a component
  const exampleDatabaseQuery = async () => {
    if (!session?.user?.tenantId) return

    try {
      // Get the database client for this tenant
      const client = await dbConnectionManager.getClient(session.user.tenantId)
      
      // Check if tenant filtering is required
      const requiresFilter = await dbConnectionManager.requiresTenantFilter(session.user.tenantId)
      
      if (requiresFilter) {
        // For shared deployments: ALWAYS include tenantId filter
        const patients = await client.patient.findMany({
          where: {
            tenantId: session.user.tenantId, // REQUIRED for shared deployments
          },
          take: 10,
        })
        console.log('Patients (with tenant filter):', patients)
      } else {
        // For isolated deployments: No tenant filter needed (physical isolation)
        const patients = await client.patient.findMany({
          take: 10,
        })
        console.log('Patients (isolated deployment):', patients)
      }
    } catch (err) {
      console.error('Database query failed:', err)
    }
  }

  if (!showExample) {
    return null
  }

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Database Connection Example
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Database Architecture Notes:</p>
              <ul className="list-disc list-inside space-y-1 text-xs">
                <li><strong>Shared Deployment:</strong> Multiple tenants share one database with tenantId filtering</li>
                <li><strong>Isolated Deployment:</strong> Each tenant has a dedicated database instance</li>
                <li><strong>Components:</strong> Should use API routes instead of direct database access</li>
                <li><strong>Tenant Filtering:</strong> Always required in shared deployments for security</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex gap-2">
          <Button 
            onClick={testConnection} 
            disabled={loading || !session?.user?.tenantId}
            size="sm"
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Test Connection
          </Button>
          <Button 
            onClick={exampleDatabaseQuery} 
            disabled={loading || !session?.user?.tenantId}
            variant="outline"
            size="sm"
          >
            Example Query
          </Button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {connectionInfo && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <h4 className="font-medium text-green-800 mb-2">Connection Information:</h4>
            <div className="text-sm text-green-700 space-y-1">
              <p><strong>Deployment Model:</strong> {connectionInfo.deploymentModel}</p>
              <p><strong>Requires Tenant Filter:</strong> {connectionInfo.requiresTenantFilter ? 'Yes' : 'No'}</p>
              <p><strong>Connection Test:</strong> {connectionInfo.testResult.success ? 'Success' : 'Failed'}</p>
              {connectionInfo.testResult.latency && (
                <p><strong>Latency:</strong> {connectionInfo.testResult.latency}ms</p>
              )}
              <p><strong>Active Connections:</strong> {connectionInfo.stats.totalConnections}</p>
              <p><strong>Shared Connections:</strong> {connectionInfo.stats.sharedConnections}</p>
              <p><strong>Isolated Connections:</strong> {connectionInfo.stats.isolatedConnections}</p>
            </div>
          </div>
        )}

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <h4 className="font-medium text-gray-800 mb-2">Code Example:</h4>
          <pre className="text-xs text-gray-600 overflow-x-auto">
{`// Get database connection for tenant
const connection = await dbConnectionManager.getConnection(tenantId)
const client = connection.client

// Check if tenant filtering is required
if (connection.requiresTenantFilter) {
  // Shared deployment: ALWAYS filter by tenantId
  const data = await client.model.findMany({
    where: { tenantId: tenantId }
  })
} else {
  // Isolated deployment: No filtering needed
  const data = await client.model.findMany()
}`}
          </pre>
        </div>
      </CardContent>
    </Card>
  )
}