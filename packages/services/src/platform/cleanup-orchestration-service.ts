import { managementDb as prisma } from '@healthai/database'
import { AuditService } from './audit-service'
import { TenantDiagnosticService, TenantDiagnosticData } from './tenant-diagnostic-service'
import { PostgresCleanupService } from '../infrastructure/postgres-cleanup-service'

import path from 'path'

// ============================================
// Data Models and Interfaces
// ============================================

export interface CleanupCandidate {
    tenantId: string
    tenantName: string
    detectedAt: Date
    state: 'partial' | 'orphaned' | 'failed' | 'stuck'
    issues: CleanupIssue[]
    priority: 'low' | 'medium' | 'high' | 'critical'
    recommendedAction: CleanupAction
    lastAttempt?: CleanupAttempt
}

export interface CleanupIssue {
    type: 'database_config_mismatch' | 'orphaned_postgresql' | 'failed_provisioning' | 'stuck_deletion'
    severity: 'warning' | 'error' | 'critical'
    description: string
    detectedAt: Date
    autoFixable: boolean
}

export interface CleanupOperation {
    type: 'diagnose' | 'recover' | 'cleanup_postgresql' | 'force_delete' | 'refresh_status'
    tenantId: string
    parameters?: Record<string, any>
    requiresConfirmation: boolean
}

export interface CleanupAuditLog {
    id: string
    tenantId: string
    operation: CleanupOperation
    initiatedBy: string
    startedAt: Date
    completedAt?: Date
    status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled'
    results?: CleanupResult
    errors?: CleanupError[]
    metadata: {
        scriptUsed?: string
        apiEndpoint?: string
        postgresqlResources?: string[]
        backupCreated?: boolean
    }
}

export interface CleanupResult {
    success: boolean
    message: string
    details?: Record<string, any>
    resourcesAffected?: string[]
    nextRecommendedAction?: CleanupAction
}

export interface CleanupError {
    code: string
    message: string
    details?: Record<string, any>
    recoverable: boolean
}

export interface CleanupAttempt {
    timestamp: Date
    operation: CleanupOperation
    result: CleanupResult
    initiatedBy: string
}

export interface CleanupAction {
    type: 'none' | 'recover' | 'cleanup' | 'force_delete' | 'manual_intervention' | 'refresh_status'
    description: string
    automated: boolean
    riskLevel: 'low' | 'medium' | 'high'
}

export interface BulkCleanupRequest {
    tenantIds: string[]
    operation: CleanupOperation
    requireIndividualConfirmation: boolean
}

export interface BulkCleanupResult {
    totalRequested: number
    successful: number
    failed: number
    skipped: number
    results: Array<{
        tenantId: string
        tenantName?: string
        success: boolean
        result?: CleanupResult
        error?: CleanupError
        skipped?: boolean
        skipReason?: string
        processedAt: Date
        duration?: number
    }>
    summary: {
        successRate: number
        totalDuration: number
        averageDuration: number
        errorsByType: Record<string, number>
        operationType: string
        completedAt: Date
    }
}

export interface DiagnosticResult {
    tenantId: string
    tenantName: string
    deploymentModel: string
    databaseConfigured: boolean
    databaseConnectable: boolean
    postgresqlResourcesExist: boolean
    state: 'clean' | 'partial' | 'orphaned' | 'failed' | 'stuck'
    issues: CleanupIssue[]
    recommendations: CleanupAction[]
    lastChecked: Date
}

// ============================================
// Cleanup Orchestration Service
// ============================================

export class CleanupOrchestrationService {

    /**
     * Detect cleanup candidates by analyzing tenant states
     * Integrates with existing diagnostic scripts
     */
    static async detectCleanupCandidates(): Promise<CleanupCandidate[]> {
        try {
            console.log('🔍 Detecting cleanup candidates...')

            // Get all isolated tenants that might have issues
            const tenants = await prisma.tenant.findMany({
                where: {
                    deploymentModel: 'isolated',
                    OR: [
                        // Has some database fields but not all (partial provisioning)
                        {
                            AND: [
                                { databaseHost: { not: null } },
                                { dedicatedDatabaseUrl: null }
                            ]
                        },
                        // Has password but no other fields
                        {
                            AND: [
                                { databasePassword: { not: null } },
                                { databaseHost: null }
                            ]
                        },
                        // Has database instance but no config
                        {
                            AND: [
                                { databaseInstance: { isNot: null } },
                                { databaseHost: null }
                            ]
                        }
                    ]
                },
                select: {
                    id: true,
                    name: true,
                    databaseHost: true,
                    databasePort: true,
                    databaseName: true,
                    databaseUsername: true,
                    databasePassword: true,
                    dedicatedDatabaseUrl: true,
                    updatedAt: true,
                    databaseInstance: true,
                }
            })

            const candidates: CleanupCandidate[] = []

            for (const tenant of tenants) {
                try {
                    // Run diagnostic analysis for each tenant
                    const diagnostic = await this.runDiagnosticAnalysis(tenant.id)

                    if (diagnostic.state !== 'clean') {
                        const candidate: CleanupCandidate = {
                            tenantId: tenant.id,
                            tenantName: tenant.name,
                            detectedAt: new Date(),
                            state: diagnostic.state,
                            issues: diagnostic.issues,
                            priority: this.calculatePriority(diagnostic.issues, tenant.updatedAt),
                            recommendedAction: this.determineRecommendedAction(diagnostic),
                            lastAttempt: await this.getLastCleanupAttempt(tenant.id)
                        }

                        candidates.push(candidate)
                    }
                } catch (error) {
                    console.error(`Error analyzing tenant ${tenant.id}:`, error)
                    // Add as critical issue if we can't even analyze it
                    candidates.push({
                        tenantId: tenant.id,
                        tenantName: tenant.name,
                        detectedAt: new Date(),
                        state: 'failed',
                        issues: [{
                            type: 'failed_provisioning',
                            severity: 'critical',
                            description: `Failed to analyze tenant state: ${error instanceof Error ? error.message : 'Unknown error'}`,
                            detectedAt: new Date(),
                            autoFixable: false
                        }],
                        priority: 'critical',
                        recommendedAction: {
                            type: 'manual_intervention',
                            description: 'Manual investigation required',
                            automated: false,
                            riskLevel: 'high'
                        }
                    })
                }
            }

            console.log(`✅ Found ${candidates.length} cleanup candidates`)
            return candidates

        } catch (error) {
            console.error('❌ Error detecting cleanup candidates:', error)
            throw error
        }
    }

    /**
     * Execute a cleanup operation for a specific tenant
     */
    static async executeCleanupOperation(
        tenantId: string,
        operation: CleanupOperation,
        initiatedBy: string
    ): Promise<CleanupResult> {

        // Log the operation start
        await AuditService.createLog({
            adminId: initiatedBy,
            adminType: 'super_admin',
            action: `cleanup_${operation.type}`,
            entityType: 'tenant',
            entityId: tenantId,
            beforeState: { operation } as Record<string, any>,
            severity: operation.type === 'force_delete' ? 'critical' : 'info'
        })

        try {
            console.log(`🔧 Executing ${operation.type} operation for tenant ${tenantId}`)

            let result: CleanupResult

            switch (operation.type) {
                case 'diagnose':
                    result = await this.executeDiagnoseOperation(tenantId)
                    break
                case 'recover':
                    result = await this.executeRecoverOperation(tenantId, operation.parameters)
                    break
                case 'cleanup_postgresql':
                    result = await this.executePostgreSQLCleanupOperation(tenantId, operation.parameters)
                    break
                case 'force_delete':
                    result = await this.executeForceDeleteOperation(tenantId, operation.parameters)
                    break
                case 'refresh_status':
                    result = await this.executeRefreshStatusOperation(tenantId)
                    break
                default:
                    throw new Error(`Unknown operation type: ${operation.type}`)
            }

            // Log successful completion
            await AuditService.createLog({
                adminId: initiatedBy,
                adminType: 'super_admin',
                action: `cleanup_${operation.type}_completed`,
                entityType: 'tenant',
                entityId: tenantId,
                afterState: { result } as Record<string, any>,
                severity: 'info'
            })

            return result

        } catch (error) {
            const errorResult: CleanupResult = {
                success: false,
                message: `Operation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                details: { error: error instanceof Error ? error.stack : error }
            }

            // Log the failure
            await AuditService.createLog({
                adminId: initiatedBy,
                adminType: 'super_admin',
                action: `cleanup_${operation.type}_failed`,
                entityType: 'tenant',
                entityId: tenantId,
                afterState: { error: errorResult } as Record<string, any>,
                severity: 'critical'
            })

            return errorResult
        }
    }

    /**
     * Execute bulk cleanup operations with safety controls and detailed progress reporting
     * Requirements: 5.2, 5.3, 5.4, 5.5
     */
    static async executeBulkCleanup(
        request: BulkCleanupRequest,
        initiatedBy: string,
        progressCallback?: (progress: {
            current: number
            total: number
            currentTenant: string
            currentTenantName?: string
            status: 'processing' | 'completed' | 'failed' | 'skipped'
        }) => void
    ): Promise<BulkCleanupResult> {

        const startTime = Date.now()
        console.log(`🔧 Starting bulk cleanup for ${request.tenantIds.length} tenants`)
        console.log(`   Operation: ${request.operation.type}`)
        console.log(`   Individual confirmation required: ${request.requireIndividualConfirmation}`)

        const result: BulkCleanupResult = {
            totalRequested: request.tenantIds.length,
            successful: 0,
            failed: 0,
            skipped: 0,
            results: [],
            summary: {
                successRate: 0,
                totalDuration: 0,
                averageDuration: 0,
                errorsByType: {},
                operationType: request.operation.type,
                completedAt: new Date()
            }
        }

        // Get tenant names for better progress reporting
        const tenantNames = await this.getTenantNames(request.tenantIds)

        // Process tenants sequentially to avoid overwhelming the system and provide detailed progress
        for (let i = 0; i < request.tenantIds.length; i++) {
            const tenantId = request.tenantIds[i]
            const tenantName = tenantNames[tenantId] || tenantId
            const operationStartTime = Date.now()

            console.log(`📋 Processing tenant ${i + 1}/${request.tenantIds.length}: ${tenantName} (${tenantId})`)

            // Report progress
            if (progressCallback) {
                progressCallback({
                    current: i + 1,
                    total: request.tenantIds.length,
                    currentTenant: tenantId,
                    currentTenantName: tenantName,
                    status: 'processing'
                })
            }

            try {
                // Safety check: For force delete operations, verify tenant exists and get confirmation
                if (request.operation.type === 'force_delete' && request.requireIndividualConfirmation) {
                    const tenant = await prisma.tenant.findUnique({
                        where: { id: tenantId },
                        select: { id: true, name: true, status: true }
                    })

                    if (!tenant) {
                        console.log(`⚠️ Tenant ${tenantId} not found, skipping`)
                        result.skipped++
                        result.results.push({
                            tenantId,
                            tenantName,
                            success: false,
                            skipped: true,
                            skipReason: 'Tenant not found',
                            processedAt: new Date(),
                            duration: Date.now() - operationStartTime
                        })

                        if (progressCallback) {
                            progressCallback({
                                current: i + 1,
                                total: request.tenantIds.length,
                                currentTenant: tenantId,
                                currentTenantName: tenantName,
                                status: 'skipped'
                            })
                        }
                        continue
                    }

                    // Additional safety check for active tenants
                    if (tenant.status === 'active') {
                        console.log(`⚠️ Tenant ${tenantId} is active, requires manual confirmation for force delete`)
                        result.skipped++
                        result.results.push({
                            tenantId,
                            tenantName,
                            success: false,
                            skipped: true,
                            skipReason: 'Active tenant requires manual confirmation for force delete',
                            processedAt: new Date(),
                            duration: Date.now() - operationStartTime
                        })

                        if (progressCallback) {
                            progressCallback({
                                current: i + 1,
                                total: request.tenantIds.length,
                                currentTenant: tenantId,
                                currentTenantName: tenantName,
                                status: 'skipped'
                            })
                        }
                        continue
                    }
                }

                // Execute the cleanup operation
                const operationResult = await this.executeCleanupOperation(
                    tenantId,
                    request.operation,
                    initiatedBy
                )

                const duration = Date.now() - operationStartTime

                if (operationResult.success) {
                    result.successful++
                    console.log(`✅ Successfully processed tenant ${tenantName}`)

                    if (progressCallback) {
                        progressCallback({
                            current: i + 1,
                            total: request.tenantIds.length,
                            currentTenant: tenantId,
                            currentTenantName: tenantName,
                            status: 'completed'
                        })
                    }
                } else {
                    result.failed++
                    console.log(`❌ Failed to process tenant ${tenantName}: ${operationResult.message}`)

                    if (progressCallback) {
                        progressCallback({
                            current: i + 1,
                            total: request.tenantIds.length,
                            currentTenant: tenantId,
                            currentTenantName: tenantName,
                            status: 'failed'
                        })
                    }
                }

                result.results.push({
                    tenantId,
                    tenantName,
                    success: operationResult.success,
                    result: operationResult,
                    processedAt: new Date(),
                    duration
                })

            } catch (error) {
                const duration = Date.now() - operationStartTime
                const errorMessage = error instanceof Error ? error.message : 'Unknown error'
                const errorCode = this.categorizeError(error)

                console.log(`❌ Error processing tenant ${tenantName}: ${errorMessage}`)

                result.failed++

                // Track error types for summary
                result.summary.errorsByType[errorCode] = (result.summary.errorsByType[errorCode] || 0) + 1

                result.results.push({
                    tenantId,
                    tenantName,
                    success: false,
                    error: {
                        code: errorCode,
                        message: errorMessage,
                        recoverable: this.isRecoverableError(error)
                    },
                    processedAt: new Date(),
                    duration
                })

                if (progressCallback) {
                    progressCallback({
                        current: i + 1,
                        total: request.tenantIds.length,
                        currentTenant: tenantId,
                        currentTenantName: tenantName,
                        status: 'failed'
                    })
                }

                // Continue with remaining tenants even if one fails (Requirement 5.3)
                console.log(`🔄 Continuing with remaining tenants despite failure`)
            }

            // Small delay between operations to prevent overwhelming the system
            if (i < request.tenantIds.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 100))
            }
        }

        // Calculate summary statistics
        const totalDuration = Date.now() - startTime
        result.summary.totalDuration = totalDuration
        result.summary.successRate = result.totalRequested > 0 ? (result.successful / result.totalRequested) * 100 : 0
        result.summary.averageDuration = result.results.length > 0
            ? result.results.reduce((sum, r) => sum + (r.duration || 0), 0) / result.results.length
            : 0
        result.summary.completedAt = new Date()

        // Log comprehensive bulk operation completion
        await AuditService.createLog({
            adminId: initiatedBy,
            adminType: 'super_admin',
            action: 'bulk_cleanup_completed',
            entityType: 'tenant',
            entityId: 'bulk',
            afterState: {
                summary: {
                    total: result.totalRequested,
                    successful: result.successful,
                    failed: result.failed,
                    skipped: result.skipped,
                    successRate: result.summary.successRate,
                    totalDuration: result.summary.totalDuration,
                    operationType: request.operation.type,
                    errorsByType: result.summary.errorsByType
                },
                tenantIds: request.tenantIds,
                requireIndividualConfirmation: request.requireIndividualConfirmation
            },
            severity: result.failed > 0 ? 'warning' : 'info'
        })

        console.log(`✅ Bulk cleanup completed:`)
        console.log(`   - Total requested: ${result.totalRequested}`)
        console.log(`   - Successful: ${result.successful}`)
        console.log(`   - Failed: ${result.failed}`)
        console.log(`   - Skipped: ${result.skipped}`)
        console.log(`   - Success rate: ${result.summary.successRate.toFixed(1)}%`)
        console.log(`   - Total duration: ${(result.summary.totalDuration / 1000).toFixed(1)}s`)
        console.log(`   - Average per tenant: ${(result.summary.averageDuration / 1000).toFixed(1)}s`)

        return result
    }

    /**
     * Schedule periodic scan for cleanup candidates
     */
    static async schedulePeriodicScan(): Promise<void> {
        try {
            console.log('⏰ Running periodic cleanup candidate scan...')

            const candidates = await this.detectCleanupCandidates()

            // Filter for critical issues that need immediate attention
            const criticalCandidates = candidates.filter(c => c.priority === 'critical')

            if (criticalCandidates.length > 0) {
                console.log(`🚨 Found ${criticalCandidates.length} critical cleanup candidates`)

                // Log critical findings for notification system
                await AuditService.createLog({
                    adminId: 'system',
                    adminType: 'super_admin',
                    action: 'critical_cleanup_candidates_detected',
                    entityType: 'system',
                    entityId: 'cleanup_scan',
                    afterState: {
                        criticalCount: criticalCandidates.length,
                        candidates: criticalCandidates.map(c => ({
                            tenantId: c.tenantId,
                            tenantName: c.tenantName,
                            state: c.state,
                            issues: c.issues.length
                        }))
                    },
                    severity: 'critical'
                })
            }

            // Check for tenants in partial state for more than 24 hours
            const staleCandidates = candidates.filter(c => {
                const hoursSinceDetection = (Date.now() - c.detectedAt.getTime()) / (1000 * 60 * 60)
                return c.state === 'partial' && hoursSinceDetection > 24
            })

            if (staleCandidates.length > 0) {
                console.log(`⏰ Found ${staleCandidates.length} stale partial provisioning candidates`)

                await AuditService.createLog({
                    adminId: 'system',
                    adminType: 'super_admin',
                    action: 'stale_partial_provisioning_detected',
                    entityType: 'system',
                    entityId: 'cleanup_scan',
                    afterState: {
                        staleCount: staleCandidates.length,
                        candidates: staleCandidates.map(c => c.tenantId)
                    },
                    severity: 'warning'
                })
            }

        } catch (error) {
            console.error('❌ Error in periodic cleanup scan:', error)

            await AuditService.createLog({
                adminId: 'system',
                adminType: 'super_admin',
                action: 'periodic_cleanup_scan_failed',
                entityType: 'system',
                entityId: 'cleanup_scan',
                afterState: { error: error instanceof Error ? error.message : 'Unknown error' },
                severity: 'critical'
            })
        }
    }

    // ============================================
    // Private Helper Methods
    // ============================================

    /**
     * Run diagnostic analysis using TenantDiagnosticService
     */
    private static async runDiagnosticAnalysis(tenantId: string): Promise<DiagnosticResult> {
        try {
            const data = await TenantDiagnosticService.checkTenantState(tenantId)

            // Map TenantDiagnosticData to DiagnosticResult
            const issues: CleanupIssue[] = []
            const recommendations: CleanupAction[] = []

            if (data.analysis?.state === 'partial_config') {
                issues.push({
                    type: 'failed_provisioning',
                    severity: 'error',
                    description: 'Tenant has partial database configuration',
                    detectedAt: new Date(),
                    autoFixable: true
                })
                recommendations.push({
                    type: 'cleanup',
                    description: 'Run cleanup to reset database configuration',
                    automated: true,
                    riskLevel: 'medium'
                })
            }

            // If deployment model is isolated but no config at all (and created long ago?)
            if (data.tenant?.deploymentModel === 'isolated' && data.analysis?.state === 'clean') {
                // This might be fine, or it might be orphaned if it's old.
                // For now, we assume 'clean' means no check needed or valid state waiting for provisioning.
            }

            return {
                tenantId,
                tenantName: data.tenant?.name || 'Unknown',
                deploymentModel: data.tenant?.deploymentModel || 'unknown',
                databaseConfigured: data.analysis?.hasCompleteConfig || false,
                databaseConnectable: false, // We don't test connection here currently
                postgresqlResourcesExist: false, // We'd need to check this via admin connection
                state: this.mapServiceStateToDiagnosticState(data.analysis?.state),
                issues,
                recommendations,
                lastChecked: new Date()
            }
        } catch (error) {
            console.error(`Failed to run diagnostic for tenant ${tenantId}:`, error)
            return {
                tenantId,
                tenantName: 'Unknown',
                deploymentModel: 'unknown',
                databaseConfigured: false,
                databaseConnectable: false,
                postgresqlResourcesExist: false,
                state: 'failed',
                issues: [{
                    type: 'failed_provisioning', // Generic fallback
                    severity: 'error',
                    description: `Diagnostic check failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                    detectedAt: new Date(),
                    autoFixable: false
                }],
                recommendations: [],
                lastChecked: new Date()
            }
        }
    }

    private static mapServiceStateToDiagnosticState(state?: string): DiagnosticResult['state'] {
        switch (state) {
            case 'clean': return 'clean';
            case 'partial_config': return 'partial'; // Maps to 'partial' in DiagnosticResult
            case 'complete_config': return 'clean'; // Complete is clean
            default: return 'failed';
        }
    }

    private static parseDatabaseUrl(url: string) {
        // postgres://user:password@host:port/database
        const match = url.match(/^postgres:\/\/(.+):(.+)@(.+):(\d+)\/(.+)$/);
        if (!match) return null;
        // Handle query parameters in database name
        const dbName = match[5].split('?')[0];

        return {
            username: match[1],
            password: match[2],
            host: match[3],
            port: parseInt(match[4]),
            database: dbName
        };
    }

    /**
     * Calculate priority based on issues and tenant age
     */
    private static calculatePriority(issues: CleanupIssue[], lastUpdated: Date): CleanupCandidate['priority'] {
        const criticalIssues = issues.filter(i => i.severity === 'critical')
        const errorIssues = issues.filter(i => i.severity === 'error')

        if (criticalIssues.length > 0) {
            return 'critical'
        }

        if (errorIssues.length > 0) {
            return 'high'
        }

        // Check if tenant has been in problematic state for a long time
        const hoursSinceUpdate = (Date.now() - lastUpdated.getTime()) / (1000 * 60 * 60)
        if (hoursSinceUpdate > 24) {
            return 'high'
        } else if (hoursSinceUpdate > 4) {
            return 'medium'
        }

        return 'low'
    }

    /**
     * Determine recommended action based on diagnostic results
     */
    private static determineRecommendedAction(diagnostic: DiagnosticResult): CleanupAction {
        if (diagnostic.state === 'partial') {
            return {
                type: 'recover',
                description: 'Attempt to recover partial provisioning using existing recovery API',
                automated: true,
                riskLevel: 'low'
            }
        }

        if (diagnostic.state === 'orphaned') {
            return {
                type: 'cleanup',
                description: 'Clean up orphaned PostgreSQL resources',
                automated: true,
                riskLevel: 'medium'
            }
        }

        if (diagnostic.state === 'failed') {
            return {
                type: 'force_delete',
                description: 'Force delete tenant with comprehensive cleanup',
                automated: false,
                riskLevel: 'high'
            }
        }

        // Default
        return {
            type: 'none',
            description: 'No action needed',
            automated: true,
            riskLevel: 'low'
        }
    }

    /**
     * Get last cleanup attempt
     */
    private static async getLastCleanupAttempt(tenantId: string): Promise<CleanupAttempt | undefined> {
        // This would typically query an audit log or separate table
        // For now we'll return undefined as we haven't implemented that yet
        return undefined;
    }

    /**
     * Stub methods for missing implementation details
     * These would be fully implemented in a real scenario
     */
    private static async executeDiagnoseOperation(tenantId: string): Promise<CleanupResult> {
        const diagnostic = await this.runDiagnosticAnalysis(tenantId)
        return {
            success: true,
            message: 'Diagnostic analysis completed',
            details: { diagnostic }
        }
    }

    private static async executeRecoverOperation(tenantId: string, params?: any): Promise<CleanupResult> {
        // Placeholder for recovery logic
        // In real implementation this would likely call TenantService.retryProvisioning
        return {
            success: false,
            message: 'Automatic recovery not yet implemented',
            nextRecommendedAction: {
                type: 'manual_intervention',
                description: 'Check logs and retry manually',
                automated: false,
                riskLevel: 'medium'
            }
        }
    }

    private static async executePostgreSQLCleanupOperation(tenantId: string, params?: any): Promise<CleanupResult> {
        try {
            // Get admin credentials from env or params
            const adminConfig = {
                host: process.env.DATABASE_HOST || 'localhost',
                port: parseInt(process.env.DATABASE_PORT || '5432'),
                username: process.env.DB_ADMIN_USER || 'postgres',
                password: process.env.DB_ADMIN_PASSWORD || '',
                ssl: false // simplified
            }

            const result = await PostgresCleanupService.cleanupPostgreSQLResources(tenantId, adminConfig)
            return {
                success: result.success,
                message: result.message,
                details: { ...result.resourcesAffected },
                resourcesAffected: result.resourcesAffected.databaseName ? [result.resourcesAffected.databaseName] : []
            }
        } catch (error) {
            return {
                success: false,
                message: `PostgreSQL cleanup failed: ${error instanceof Error ? error.message : 'Unknown error'}`
            }
        }
    }

    private static async executeForceDeleteOperation(tenantId: string, params?: any): Promise<CleanupResult> {
        // Placeholder for force delete
        return {
            success: false,
            message: 'Force delete not yet implemented'
        }
    }

    private static async executeRefreshStatusOperation(tenantId: string): Promise<CleanupResult> {
        const diagnostic = await this.runDiagnosticAnalysis(tenantId)
        return {
            success: true,
            message: 'Status refreshed',
            details: { diagnostic }
        }
    }

    private static async getTenantNames(tenantIds: string[]): Promise<Record<string, string>> {
        const tenants = await prisma.tenant.findMany({
            where: { id: { in: tenantIds } },
            select: { id: true, name: true }
        })

        return tenants.reduce((acc, t) => {
            acc[t.id] = t.name
            return acc
        }, {} as Record<string, string>)
    }

    private static categorizeError(error: unknown): string {
        if (error instanceof Error) {
            if (error.message.includes('timeout')) return 'timeout'
            if (error.message.includes('connection')) return 'connection_error'
            if (error.message.includes('not found')) return 'not_found'
        }
        return 'unknown_error'
    }

    private static isRecoverableError(error: unknown): boolean {
        const msg = error instanceof Error ? error.message.toLowerCase() : ''
        return msg.includes('timeout') || msg.includes('connection')
    }
}
