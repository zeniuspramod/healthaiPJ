import { prisma } from '@/lib/db'
import { Client } from 'pg'
import { DatabaseConfigurationService } from './database-configuration-service'

// ============================================
// Database Status Validation Service
// ============================================
// Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 6.1, 6.2

export interface ConnectionStatus {
  connected: boolean
  error?: string
  details?: {
    host: string
    port: number
    database: string
    username: string
    ssl: boolean
  }
  lastChecked: Date
  validationMethod: 'live' | 'cached'
  diagnostics?: {
    canRestore: boolean
    canCleanup: boolean
    suggestedActions: string[]
  }
}

export interface OrphanedResource {
  type: 'database' | 'user' | 'schema'
  name: string
  tenantId?: string
  canCleanup: boolean
  details?: Record<string, any>
  matchesPattern: boolean
  crossReferenceResult: 'orphaned' | 'known' | 'uncertain'
}

export interface SyncResult {
  success: boolean
  changes: Array<{
    type: 'config_updated' | 'status_synced' | 'mismatch_detected' | 'restore_option' | 'cleanup_option'
    description: string
    before?: any
    after?: any
  }>
  errors?: string[]
  options?: {
    canRestore: boolean
    canCleanup: boolean
    diagnosticTools: string[]
  }
}

export interface DatabaseConfig {
  host: string
  port: number
  database: string
  username: string
  password: string
  ssl?: boolean
}

export interface ResourceInventory {
  databases: Array<{ 
    name: string
    owner: string
    size?: string
    matchesPattern: boolean
    tenantId?: string
    cleanupRecommendation: 'safe' | 'caution' | 'unsafe'
  }>
  users: Array<{ 
    name: string
    canLogin: boolean
    memberOf: string[]
    matchesPattern: boolean
    tenantId?: string
    cleanupRecommendation: 'safe' | 'caution' | 'unsafe'
  }>
  schemas: Array<{ 
    name: string
    database: string
    owner: string
    matchesPattern: boolean
    tenantId?: string
    cleanupRecommendation: 'safe' | 'caution' | 'unsafe'
  }>
}

export class DatabaseStatusValidator {
  
  /**
   * Validate database connection for a tenant with live validation
   * Requirements: 7.1 - Perform live connection validation rather than relying on cached status
   */
  static async validateConnection(tenantId: string, forceLive: boolean = true): Promise<ConnectionStatus> {
    try {
      console.log(`🔍 Validating connection for tenant ${tenantId} (live: ${forceLive})`)
      
      // Get tenant configuration using the existing service
      const config = await DatabaseConfigurationService.getConfiguration(tenantId)
      
      if (!config) {
        return {
          connected: false,
          error: 'No database configuration found',
          lastChecked: new Date(),
          validationMethod: 'live',
          diagnostics: {
            canRestore: false,
            canCleanup: true,
            suggestedActions: ['Configure database connection', 'Provision new database']
          }
        }
      }

      // Perform live connection test
      const testResult = await DatabaseConfigurationService.testConnection(config)
      
      const diagnostics = this.generateDiagnostics(testResult, config)

      return {
        connected: testResult.success,
        error: testResult.error || (!testResult.success ? testResult.message : undefined),
        details: {
          host: config.host,
          port: config.port,
          database: config.database,
          username: config.username,
          ssl: config.ssl ?? false
        },
        lastChecked: new Date(),
        validationMethod: 'live',
        diagnostics
      }

    } catch (error) {
      return {
        connected: false,
        error: `Validation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
        lastChecked: new Date(),
        validationMethod: 'live',
        diagnostics: {
          canRestore: false,
          canCleanup: true,
          suggestedActions: ['Check configuration', 'Review error logs']
        }
      }
    }
  }

  /**
   * Generate diagnostic information and suggested actions
   * Requirements: 7.4 - Offer diagnostic tools and cleanup options when connection fails
   */
  private static generateDiagnostics(testResult: any, config: DatabaseConfig): ConnectionStatus['diagnostics'] {
    if (testResult.success) {
      return {
        canRestore: false,
        canCleanup: false,
        suggestedActions: ['Connection is healthy']
      }
    }

    const suggestedActions: string[] = []
    let canRestore = false
    let canCleanup = true

    const errorMsg = (testResult.error || testResult.message || '').toLowerCase()

    if (errorMsg.includes('connection refused') || errorMsg.includes('econnrefused')) {
      suggestedActions.push('Check if PostgreSQL server is running')
      suggestedActions.push('Verify host and port configuration')
      suggestedActions.push('Check firewall settings')
      canRestore = true
    } else if (errorMsg.includes('authentication') || errorMsg.includes('password')) {
      suggestedActions.push('Verify username and password')
      suggestedActions.push('Check user permissions in PostgreSQL')
      canRestore = true
    } else if (errorMsg.includes('database') && errorMsg.includes('does not exist')) {
      suggestedActions.push('Database may have been manually deleted')
      suggestedActions.push('Consider provisioning a new database')
      suggestedActions.push('Or restore from backup if available')
      canRestore = true
    } else if (errorMsg.includes('timeout')) {
      suggestedActions.push('Check network connectivity')
      suggestedActions.push('Verify PostgreSQL server is responsive')
      canRestore = true
    } else if (errorMsg.includes('host') || errorMsg.includes('enotfound')) {
      suggestedActions.push('Verify hostname is correct')
      suggestedActions.push('Check DNS resolution')
      canRestore = true
    } else {
      suggestedActions.push('Review detailed error message')
      suggestedActions.push('Check PostgreSQL server logs')
      suggestedActions.push('Consider manual database inspection')
    }

    return {
      canRestore,
      canCleanup,
      suggestedActions
    }
  }

  /**
   * Refresh status for a tenant and update database records
   * Requirements: 7.5 - Provide a refresh mechanism to re-validate database connections on demand
   */
  static async refreshStatus(tenantId: string): Promise<void> {
    try {
      console.log(`🔄 Refreshing status for tenant ${tenantId}`)
      
      // Force live validation
      const status = await this.validateConnection(tenantId, true)
      
      // Update database instance status if it exists
      const dbInstance = await prisma.databaseInstance.findFirst({
        where: { tenantId: tenantId }
      })

      if (dbInstance) {
        await prisma.databaseInstance.update({
          where: { id: dbInstance.id },
          data: {
            status: status.connected ? 'active' : 'failed',
            updatedAt: new Date(),
          }
        })
      }

      // Log status check in configuration history with enhanced information
      await prisma.databaseConfigHistory.create({
        data: {
          tenantId: tenantId,
          action: 'status_refresh',
          changes: {
            connected: status.connected,
            error: status.error,
            checkedAt: status.lastChecked,
            validationMethod: status.validationMethod,
            diagnostics: status.diagnostics
          },
          timestamp: new Date(),
          changedBy: 'system' // System-initiated check
        }
      })

      console.log(`✅ Status refreshed for tenant ${tenantId}: ${status.connected ? 'connected' : 'disconnected'}`)

    } catch (error) {
      console.error(`Error refreshing status for tenant ${tenantId}:`, error)
      
      // Log the error in configuration history
      await prisma.databaseConfigHistory.create({
        data: {
          tenantId: tenantId,
          action: 'status_refresh_failed',
          changes: {
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date()
          },
          timestamp: new Date(),
          changedBy: 'system'
        }
      }).catch(logError => {
        console.error('Failed to log refresh error:', logError)
      })
      
      throw error
    }
  }

  /**
   * Detect orphaned PostgreSQL resources with enhanced pattern matching and cross-referencing
   * Requirements: 6.1 - Identify databases and users matching tenant naming patterns
   * Requirements: 6.2 - Cross-reference with existing tenant records
   */
  static async detectOrphanedResources(connectionConfig: DatabaseConfig): Promise<OrphanedResource[]> {
    try {
      console.log('🔍 Detecting orphaned PostgreSQL resources with enhanced pattern matching...')
      
      const client = new Client({
        host: connectionConfig.host,
        port: connectionConfig.port,
        database: 'postgres', // Connect to postgres database to list all databases
        user: connectionConfig.username,
        password: connectionConfig.password,
        ssl: connectionConfig.ssl,
      })

      await client.connect()
      
      const orphanedResources: OrphanedResource[] = []

      try {
        // Enhanced pattern matching for databases
        const databasesResult = await client.query(`
          SELECT 
            datname,
            pg_get_userbyid(datdba) as owner,
            pg_size_pretty(pg_database_size(datname)) as size
          FROM pg_database 
          WHERE (datname LIKE 'tenant_%' OR datname ~ '^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$')
          AND datname NOT IN ('template0', 'template1', 'postgres')
          ORDER BY datname
        `)

        // Enhanced pattern matching for users
        const usersResult = await client.query(`
          SELECT 
            rolname,
            rolcanlogin,
            array_agg(m.rolname) FILTER (WHERE m.rolname IS NOT NULL) as member_of
          FROM pg_roles r
          LEFT JOIN pg_auth_members am ON r.oid = am.member
          LEFT JOIN pg_roles m ON am.roleid = m.oid
          WHERE (rolname LIKE 'user_%' OR rolname ~ '^tenant_[a-f0-9_]+$')
          AND rolname NOT LIKE 'pg_%'
          AND rolname != 'postgres'
          GROUP BY r.rolname, r.rolcanlogin
          ORDER BY r.rolname
        `)

        // Get all tenant records for cross-referencing
        const tenants = await prisma.tenant.findMany({
          where: { deploymentModel: 'isolated' },
          select: { 
            id: true, 
            name: true,
            databaseName: true, 
            databaseUsername: true,
            databaseHost: true,
            databasePort: true
          }
        })

        // Create lookup maps for cross-referencing
        const knownDatabases = new Map<string, any>()
        const knownUsers = new Map<string, any>()
        const tenantsByHost = new Map<string, any[]>()

        tenants.forEach(tenant => {
          if (tenant.databaseName) {
            knownDatabases.set(tenant.databaseName, tenant)
          }
          if (tenant.databaseUsername) {
            knownUsers.set(tenant.databaseUsername, tenant)
          }
          
          // Group tenants by host for better cross-referencing
          const hostKey = `${tenant.databaseHost}:${tenant.databasePort}`
          if (!tenantsByHost.has(hostKey)) {
            tenantsByHost.set(hostKey, [])
          }
          tenantsByHost.get(hostKey)!.push(tenant)
        })

        // Analyze databases
        for (const row of databasesResult.rows) {
          const dbName = row.datname
          const matchesPattern = this.matchesTenantPattern(dbName)
          
          let crossReferenceResult: OrphanedResource['crossReferenceResult'] = 'orphaned'
          let extractedTenantId: string | undefined

          if (knownDatabases.has(dbName)) {
            crossReferenceResult = 'known'
          } else {
            // Try to extract tenant ID and cross-reference
            extractedTenantId = this.extractTenantId(dbName)
            if (extractedTenantId) {
              const matchingTenant = tenants.find(t => t.id === extractedTenantId)
              if (matchingTenant) {
                crossReferenceResult = 'uncertain' // Pattern matches but different database name
              }
            }
          }

          if (crossReferenceResult === 'orphaned') {
            orphanedResources.push({
              type: 'database',
              name: dbName,
              tenantId: extractedTenantId,
              canCleanup: await this.canSafelyCleanupDatabase(client, dbName),
              matchesPattern,
              crossReferenceResult,
              details: {
                owner: row.owner,
                size: row.size,
                pattern: matchesPattern ? 'tenant_*' : 'uuid-like',
                extractedTenantId,
                host: connectionConfig.host,
                port: connectionConfig.port
              }
            })
          }
        }

        // Analyze users
        for (const row of usersResult.rows) {
          const userName = row.rolname
          const matchesPattern = this.matchesTenantUserPattern(userName)
          
          let crossReferenceResult: OrphanedResource['crossReferenceResult'] = 'orphaned'
          let extractedTenantId: string | undefined

          if (knownUsers.has(userName)) {
            crossReferenceResult = 'known'
          } else {
            // Try to extract tenant ID and cross-reference
            extractedTenantId = this.extractTenantIdFromUser(userName)
            if (extractedTenantId) {
              const matchingTenant = tenants.find(t => t.id === extractedTenantId)
              if (matchingTenant) {
                crossReferenceResult = 'uncertain' // Pattern matches but different username
              }
            }
          }

          if (crossReferenceResult === 'orphaned') {
            orphanedResources.push({
              type: 'user',
              name: userName,
              tenantId: extractedTenantId,
              canCleanup: await this.canSafelyCleanupUser(client, userName),
              matchesPattern,
              crossReferenceResult,
              details: {
                canLogin: row.rolcanlogin,
                memberOf: row.member_of || [],
                pattern: matchesPattern ? 'user_*' : 'tenant_*',
                extractedTenantId,
                host: connectionConfig.host,
                port: connectionConfig.port
              }
            })
          }
        }

      } finally {
        await client.end()
      }

      console.log(`✅ Found ${orphanedResources.length} orphaned resources (${orphanedResources.filter(r => r.type === 'database').length} databases, ${orphanedResources.filter(r => r.type === 'user').length} users)`)
      return orphanedResources

    } catch (error) {
      console.error('❌ Error detecting orphaned resources:', error)
      throw error
    }
  }

  /**
   * Check if a database name matches tenant naming patterns
   */
  private static matchesTenantPattern(name: string): boolean {
    return /^tenant_/.test(name) || /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(name)
  }

  /**
   * Check if a user name matches tenant user naming patterns
   */
  private static matchesTenantUserPattern(name: string): boolean {
    return /^user_/.test(name) || /^tenant_[a-f0-9_]+$/.test(name)
  }

  /**
   * Extract tenant ID from database name
   */
  private static extractTenantId(dbName: string): string | undefined {
    // Try tenant_xxx pattern
    const tenantMatch = dbName.match(/^tenant_(.+)/)
    if (tenantMatch) {
      return tenantMatch[1].replace(/_/g, '-')
    }
    
    // Try UUID pattern
    const uuidMatch = dbName.match(/^([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/)
    if (uuidMatch) {
      return uuidMatch[1]
    }
    
    return undefined
  }

  /**
   * Extract tenant ID from user name
   */
  private static extractTenantIdFromUser(userName: string): string | undefined {
    // Try user_xxx pattern
    const userMatch = userName.match(/^user_(.+)/)
    if (userMatch) {
      return userMatch[1]
    }
    
    // Try tenant_xxx pattern
    const tenantMatch = userName.match(/^tenant_(.+)/)
    if (tenantMatch) {
      return tenantMatch[1].replace(/_/g, '-')
    }
    
    return undefined
  }

  /**
   * Check if a database can be safely cleaned up
   */
  private static async canSafelyCleanupDatabase(client: Client, dbName: string): Promise<boolean> {
    try {
      // Check for active connections
      const connectionsResult = await client.query(`
        SELECT count(*) as connection_count
        FROM pg_stat_activity 
        WHERE datname = $1 
        AND pid != pg_backend_pid()
      `, [dbName])
      
      const activeConnections = parseInt(connectionsResult.rows[0]?.connection_count || '0')
      return activeConnections === 0
    } catch (error) {
      console.warn(`Could not check connections for database ${dbName}:`, error)
      return false // Err on the side of caution
    }
  }

  /**
   * Check if a user can be safely cleaned up
   */
  private static async canSafelyCleanupUser(client: Client, userName: string): Promise<boolean> {
    try {
      // Check if user owns any databases
      const ownershipResult = await client.query(`
        SELECT count(*) as owned_databases
        FROM pg_database d
        JOIN pg_roles r ON d.datdba = r.oid
        WHERE r.rolname = $1
      `, [userName])
      
      const ownedDatabases = parseInt(ownershipResult.rows[0]?.owned_databases || '0')
      
      // Check for active sessions
      const sessionsResult = await client.query(`
        SELECT count(*) as active_sessions
        FROM pg_stat_activity
        WHERE usename = $1
      `, [userName])
      
      const activeSessions = parseInt(sessionsResult.rows[0]?.active_sessions || '0')
      
      return ownedDatabases === 0 && activeSessions === 0
    } catch (error) {
      console.warn(`Could not check safety for user ${userName}:`, error)
      return false // Err on the side of caution
    }
  }

  /**
   * Sync configuration state between database and tenant records with enhanced options
   * Requirements: 7.2 - Detect disconnected state and update interface
   * Requirements: 7.3 - Provide options to restore database or clean up configuration
   */
  static async syncConfigurationState(tenantId: string): Promise<SyncResult> {
    try {
      console.log(`🔄 Syncing configuration state for tenant ${tenantId}`)
      
      const result: SyncResult = {
        success: true,
        changes: [],
        options: {
          canRestore: false,
          canCleanup: false,
          diagnosticTools: []
        }
      }

      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: {
          id: true,
          name: true,
          databaseHost: true,
          databasePort: true,
          databaseName: true,
          databaseUsername: true,
          databasePassword: true,
          databaseSSL: true,
          dedicatedDatabaseUrl: true,
          databaseInstance: true,
        }
      })

      if (!tenant) {
        return {
          success: false,
          changes: [],
          errors: ['Tenant not found']
        }
      }

      // Check if database instance record exists but tenant config doesn't
      if (tenant.databaseInstance && !tenant.databaseHost) {
        result.changes.push({
          type: 'mismatch_detected',
          description: 'Database instance exists but tenant configuration is missing',
          before: { hasConfig: false, hasInstance: true },
          after: { recommendation: 'sync_from_instance_or_cleanup' }
        })
        
        result.options!.canRestore = true
        result.options!.canCleanup = true
        result.options!.diagnosticTools.push('Sync configuration from instance record')
      }

      // Check if tenant config exists but database instance doesn't
      if (tenant.databaseHost && !tenant.databaseInstance) {
        result.changes.push({
          type: 'mismatch_detected',
          description: 'Tenant configuration exists but database instance record is missing',
          before: { hasConfig: true, hasInstance: false },
          after: { recommendation: 'create_instance_record_or_cleanup_config' }
        })
        
        result.options!.canRestore = true
        result.options!.canCleanup = true
        result.options!.diagnosticTools.push('Create missing instance record')
      }

      // Validate connection if configuration exists
      if (tenant.databaseHost) {
        const connectionStatus = await this.validateConnection(tenantId, true)
        
        if (!connectionStatus.connected) {
          // Requirements: 7.2 - Detect disconnected state
          result.changes.push({
            type: 'mismatch_detected',
            description: 'Configuration exists but database is not accessible - may have been manually deleted',
            before: { configured: true, accessible: false },
            after: { 
              error: connectionStatus.error,
              diagnostics: connectionStatus.diagnostics
            }
          })

          // Requirements: 7.3 - Provide restore/cleanup options
          if (connectionStatus.diagnostics?.canRestore) {
            result.changes.push({
              type: 'restore_option',
              description: 'Database restoration may be possible',
              after: {
                actions: connectionStatus.diagnostics.suggestedActions
              }
            })
            result.options!.canRestore = true
          }

          result.changes.push({
            type: 'cleanup_option',
            description: 'Configuration cleanup is available',
            after: {
              actions: ['Remove database configuration', 'Clean up tenant records']
            }
          })
          result.options!.canCleanup = true
          
          // Add diagnostic tools
          result.options!.diagnosticTools.push(
            'Test connection manually',
            'Check PostgreSQL server logs',
            'Verify database exists in PostgreSQL',
            'Run orphaned resource detection'
          )

        } else {
          result.changes.push({
            type: 'status_synced',
            description: 'Configuration verified and database is accessible',
            after: { status: 'healthy' }
          })
        }
      } else {
        // No configuration exists
        result.options!.canRestore = true
        result.options!.diagnosticTools.push('Provision new database', 'Import configuration from backup')
      }

      // Update last sync timestamp
      if (tenant.databaseInstance) {
        await prisma.databaseInstance.update({
          where: { id: tenant.databaseInstance.id },
          data: {
            updatedAt: new Date(),
          }
        })
      }

      // Log sync operation
      await prisma.databaseConfigHistory.create({
        data: {
          tenantId: tenantId,
          action: 'configuration_sync',
          changes: {
            syncResult: result.changes,
            options: result.options,
            timestamp: new Date()
          },
          timestamp: new Date(),
          changedBy: 'system'
        }
      })

      return result

    } catch (error) {
      return {
        success: false,
        changes: [],
        errors: [`Sync failed: ${error instanceof Error ? error.message : 'Unknown error'}`],
        options: {
          canRestore: false,
          canCleanup: true,
          diagnosticTools: ['Check error logs', 'Manual investigation required']
        }
      }
    }
  }

  /**
   * Verify no active connections before cleanup
   */
  static async verifyNoActiveConnections(
    connectionConfig: DatabaseConfig, 
    targetDatabase: string
  ): Promise<{ safe: boolean; activeConnections: number; details?: any[] }> {
    try {
      const client = new Client({
        host: connectionConfig.host,
        port: connectionConfig.port,
        database: 'postgres',
        user: connectionConfig.username,
        password: connectionConfig.password,
        ssl: connectionConfig.ssl,
      })

      await client.connect()

      try {
        const result = await client.query(`
          SELECT 
            pid,
            usename,
            application_name,
            client_addr,
            state,
            query_start,
            state_change
          FROM pg_stat_activity 
          WHERE datname = $1 
          AND pid != pg_backend_pid()
        `, [targetDatabase])

        await client.end()

        return {
          safe: result.rows.length === 0,
          activeConnections: result.rows.length,
          details: result.rows
        }

      } finally {
        await client.end()
      }

    } catch (error) {
      console.error('Error checking active connections:', error)
      return {
        safe: false,
        activeConnections: -1,
        details: [{ error: error instanceof Error ? error.message : 'Unknown error' }]
      }
    }
  }

  /**
   * Get PostgreSQL resource inventory with cleanup recommendations
   * Requirements: 6.1, 6.2 - Provide PostgreSQL resource inventory with cleanup recommendations
   */
  static async getResourceInventory(connectionConfig: DatabaseConfig): Promise<ResourceInventory> {
    try {
      console.log('📊 Getting PostgreSQL resource inventory with cleanup recommendations...')
      
      const client = new Client({
        host: connectionConfig.host,
        port: connectionConfig.port,
        database: 'postgres',
        user: connectionConfig.username,
        password: connectionConfig.password,
        ssl: connectionConfig.ssl,
      })

      await client.connect()

      try {
        // Get databases with enhanced information
        const databasesResult = await client.query(`
          SELECT 
            d.datname as name,
            r.rolname as owner,
            pg_size_pretty(pg_database_size(d.datname)) as size,
            pg_database_size(d.datname) as size_bytes,
            (SELECT count(*) FROM pg_stat_activity WHERE datname = d.datname) as active_connections
          FROM pg_database d
          JOIN pg_roles r ON d.datdba = r.oid
          WHERE d.datname NOT IN ('template0', 'template1', 'postgres')
          ORDER BY d.datname
        `)

        // Get users/roles with enhanced information
        const usersResult = await client.query(`
          SELECT 
            r.rolname as name,
            r.rolcanlogin as can_login,
            array_agg(m.rolname) FILTER (WHERE m.rolname IS NOT NULL) as member_of,
            (SELECT count(*) FROM pg_database d WHERE d.datdba = r.oid) as owned_databases,
            (SELECT count(*) FROM pg_stat_activity WHERE usename = r.rolname) as active_sessions
          FROM pg_roles r
          LEFT JOIN pg_auth_members am ON r.oid = am.member
          LEFT JOIN pg_roles m ON am.roleid = m.oid
          WHERE r.rolname NOT LIKE 'pg_%'
          AND r.rolname != 'postgres'
          GROUP BY r.rolname, r.rolcanlogin, r.oid
          ORDER BY r.rolname
        `)

        // Get tenant records for cross-referencing
        const tenants = await prisma.tenant.findMany({
          where: { deploymentModel: 'isolated' },
          select: { 
            id: true, 
            name: true,
            databaseName: true, 
            databaseUsername: true,
            databaseHost: true,
            databasePort: true
          }
        })

        const knownDatabases = new Set(tenants.map(t => t.databaseName).filter(Boolean))
        const knownUsers = new Set(tenants.map(t => t.databaseUsername).filter(Boolean))

        // Process databases
        const databases = databasesResult.rows.map(row => {
          const matchesPattern = this.matchesTenantPattern(row.name)
          const tenantId = this.extractTenantId(row.name)
          const isKnown = knownDatabases.has(row.name)
          const activeConnections = parseInt(row.active_connections || '0')
          const sizeBytes = parseInt(row.size_bytes || '0')

          let cleanupRecommendation: 'safe' | 'caution' | 'unsafe' = 'safe'
          
          if (isKnown) {
            cleanupRecommendation = 'unsafe' // Known tenant database
          } else if (activeConnections > 0) {
            cleanupRecommendation = 'unsafe' // Has active connections
          } else if (sizeBytes > 100 * 1024 * 1024) { // > 100MB
            cleanupRecommendation = 'caution' // Large database
          } else if (!matchesPattern) {
            cleanupRecommendation = 'caution' // Doesn't match expected patterns
          }

          return {
            name: row.name,
            owner: row.owner,
            size: row.size,
            matchesPattern,
            tenantId,
            cleanupRecommendation
          }
        })

        // Process users
        const users = usersResult.rows.map(row => {
          const matchesPattern = this.matchesTenantUserPattern(row.name)
          const tenantId = this.extractTenantIdFromUser(row.name)
          const isKnown = knownUsers.has(row.name)
          const ownedDatabases = parseInt(row.owned_databases || '0')
          const activeSessions = parseInt(row.active_sessions || '0')

          let cleanupRecommendation: 'safe' | 'caution' | 'unsafe' = 'safe'
          
          if (isKnown) {
            cleanupRecommendation = 'unsafe' // Known tenant user
          } else if (activeSessions > 0) {
            cleanupRecommendation = 'unsafe' // Has active sessions
          } else if (ownedDatabases > 0) {
            cleanupRecommendation = 'unsafe' // Owns databases
          } else if (!matchesPattern) {
            cleanupRecommendation = 'caution' // Doesn't match expected patterns
          }

          return {
            name: row.name,
            canLogin: row.can_login,
            memberOf: row.member_of || [],
            matchesPattern,
            tenantId,
            cleanupRecommendation
          }
        })

        // Get schemas (simplified - would need to connect to each database for full schema info)
        const schemas: ResourceInventory['schemas'] = []

        const inventory: ResourceInventory = {
          databases,
          users,
          schemas
        }

        console.log(`✅ Resource inventory complete: ${databases.length} databases, ${users.length} users`)
        console.log(`   Safe to cleanup: ${databases.filter(d => d.cleanupRecommendation === 'safe').length} databases, ${users.filter(u => u.cleanupRecommendation === 'safe').length} users`)
        console.log(`   Caution required: ${databases.filter(d => d.cleanupRecommendation === 'caution').length} databases, ${users.filter(u => u.cleanupRecommendation === 'caution').length} users`)
        console.log(`   Unsafe to cleanup: ${databases.filter(d => d.cleanupRecommendation === 'unsafe').length} databases, ${users.filter(u => u.cleanupRecommendation === 'unsafe').length} users`)

        return inventory

      } finally {
        await client.end()
      }

    } catch (error) {
      console.error('❌ Error getting resource inventory:', error)
      throw error
    }
  }
}