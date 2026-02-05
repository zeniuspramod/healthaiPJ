
import { managementDb as prisma } from '@healthai/database'

export interface CreateAuditLogData {
    adminId: string
    adminType: 'super_admin' | 'platform_admin'
    action: string
    entityType: string
    entityId: string
    beforeState?: any
    afterState?: any
    ipAddress?: string
    userAgent?: string
    severity?: 'info' | 'warning' | 'critical'
}

export interface AuditLogFilters {
    adminId?: string
    action?: string
    entityType?: string
    entityId?: string
    severity?: string
    startDate?: Date
    endDate?: Date
    page?: number
    pageSize?: number
}

export class AuditService {
    /**
     * Create an audit log entry
     * 
     * Note: If the adminId doesn't exist in SuperAdmin table, the log is written to console
     * instead of failing. This handles edge cases like mismatched AuthIdentity.userId.
     */
    static async createLog(data: CreateAuditLogData) {
        try {
            // Debug: Log the adminId being used
            console.log('[AUDIT] Creating audit log with adminId:', data.adminId, 'action:', data.action)
            
            return await prisma.auditLog.create({
                data: {
                    adminId: data.adminId,
                    adminType: data.adminType,
                    action: data.action,
                    entityType: data.entityType,
                    entityId: data.entityId,
                    beforeState: data.beforeState,
                    afterState: data.afterState,
                    ipAddress: data.ipAddress,
                    userAgent: data.userAgent,
                    severity: data.severity || 'info',
                },
            })
        } catch (error: any) {
            // Handle foreign key constraint violation gracefully
            if (error?.code === 'P2003' || error?.message?.includes('Foreign key constraint')) {
                console.warn('[AUDIT] Failed to create audit log - adminId not found in SuperAdmin table:', {
                    adminId: data.adminId,
                    action: data.action,
                    entityType: data.entityType,
                    entityId: data.entityId,
                    severity: data.severity || 'info',
                    timestamp: new Date().toISOString(),
                    errorCode: error?.code,
                    errorMessage: error?.message,
                })
                return null
            }
            throw error
        }
    }

    /**
     * General log action method
     */
    static async logAction(
        adminId: string,
        action: string,
        entityType: string,
        entityId: string,
        details: {
            beforeState?: any
            afterState?: any
            ipAddress?: string
            userAgent?: string
            severity?: 'info' | 'warning' | 'critical'
        } = {}
    ) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action,
            entityType,
            entityId,
            ...details
        })
    }

    /**
     * Get audit logs with filters
     */
    static async getLogs(filters: AuditLogFilters = {}) {
        const {
            adminId,
            action,
            entityType,
            entityId,
            severity,
            startDate,
            endDate,
            page = 1,
            pageSize = 50,
        } = filters

        const where: any = {}

        if (adminId) {
            where.adminId = adminId
        }

        if (action) {
            where.action = action
        }

        if (entityType) {
            where.entityType = entityType
        }

        if (entityId) {
            where.entityId = entityId
        }

        if (severity) {
            where.severity = severity
        }

        if (startDate || endDate) {
            where.createdAt = {}
            if (startDate) {
                where.createdAt.gte = startDate
            }
            if (endDate) {
                where.createdAt.lte = endDate
            }
        }

        const [logs, total] = await Promise.all([
            prisma.auditLog.findMany({
                where,
                include: {
                    admin: {
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
                skip: (page - 1) * pageSize,
                take: pageSize,
                orderBy: { createdAt: 'desc' },
            }),
            prisma.auditLog.count({ where }),
        ])

        return {
            logs,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        }
    }

    /**
     * Get audit log by ID
     */
    static async getLogById(logId: string) {
        return prisma.auditLog.findUnique({
            where: { id: logId },
            include: {
                admin: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        })
    }

    /**
     * Get audit logs for a specific entity
     */
    static async getEntityLogs(entityType: string, entityId: string) {
        return prisma.auditLog.findMany({
            where: {
                entityType,
                entityId,
            },
            include: {
                admin: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        })
    }

    /**
     * Get recent critical logs
     */
    static async getCriticalLogs(limit: number = 10) {
        return prisma.auditLog.findMany({
            where: {
                severity: 'critical',
            },
            include: {
                admin: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            take: limit,
            orderBy: { createdAt: 'desc' },
        })
    }

    /**
     * Get audit log statistics
     */
    static async getStatistics(startDate?: Date, endDate?: Date) {
        const where: any = {}

        if (startDate || endDate) {
            where.createdAt = {}
            if (startDate) {
                where.createdAt.gte = startDate
            }
            if (endDate) {
                where.createdAt.lte = endDate
            }
        }

        const [total, bySeverity, byAction, byEntityType] = await Promise.all([
            prisma.auditLog.count({ where }),
            prisma.auditLog.groupBy({
                by: ['severity'],
                where,
                _count: true,
            }),
            prisma.auditLog.groupBy({
                by: ['action'],
                where,
                _count: true,
                orderBy: {
                    _count: {
                        action: 'desc',
                    },
                },
                take: 10,
            }),
            prisma.auditLog.groupBy({
                by: ['entityType'],
                where,
                _count: true,
                orderBy: {
                    _count: {
                        entityType: 'desc',
                    },
                },
            }),
        ])

        return {
            total,
            bySeverity: bySeverity.map((item) => ({
                severity: item.severity,
                count: item._count,
            })),
            byAction: byAction.map((item) => ({
                action: item.action,
                count: item._count,
            })),
            byEntityType: byEntityType.map((item) => ({
                entityType: item.entityType,
                count: item._count,
            })),
        }
    }

    /**
     * Log super admin action (helper method)
     */
    static async logSuperAdminAction(
        adminId: string,
        action: string,
        entityType: string,
        entityId: string,
        options: {
            beforeState?: any
            afterState?: any
            ipAddress?: string
            userAgent?: string
            severity?: 'info' | 'warning' | 'critical'
        } = {}
    ) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action,
            entityType,
            entityId,
            ...options,
        })
    }

    /**
     * Export audit logs to CSV format
     */
    static async exportAuditLogs(startDate?: Date, endDate?: Date): Promise<string> {
        const where: any = {}

        if (startDate || endDate) {
            where.createdAt = {}
            if (startDate) where.createdAt.gte = startDate
            if (endDate) where.createdAt.lte = endDate
        }

        const logs = await prisma.auditLog.findMany({
            where,
            orderBy: { createdAt: 'desc' },
        })

        // Build CSV
        const headers = [
            'Timestamp',
            'Admin ID',
            'Admin Type',
            'Action',
            'Entity Type',
            'Entity ID',
            'Severity',
            'IP Address',
            'User Agent',
            'Before State',
            'After State',
        ]

        const rows = logs.map((log) => [
            log.createdAt.toISOString(),
            log.adminId,
            log.adminType,
            log.action,
            log.entityType,
            log.entityId,
            log.severity,
            log.ipAddress || '',
            log.userAgent || '',
            log.beforeState ? JSON.stringify(log.beforeState) : '',
            log.afterState ? JSON.stringify(log.afterState) : '',
        ])

        const csvRows = [headers, ...rows]
        return csvRows.map((row) => row.map((cell) => `"${cell}"`).join(',')).join('\n')
    }

    /**
     * Helper method for logging tenant creation
     */
    static async logTenantCreation(adminId: string, tenant: any, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'create_tenant',
            entityType: 'tenant',
            entityId: tenant.id,
            afterState: tenant,
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging tenant status changes
     */
    static async logTenantStatusChange(adminId: string, tenantId: string, oldStatus: string, newStatus: string, reason?: string, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'update_tenant_status',
            entityType: 'tenant',
            entityId: tenantId,
            beforeState: { status: oldStatus },
            afterState: { status: newStatus, reason },
            ipAddress,
            userAgent,
            severity: newStatus === 'suspended' ? 'warning' : 'info',
        })
    }

    /**
     * Helper method for logging tenant admin creation
     */
    static async logTenantAdminCreation(adminId: string, tenantId: string, adminEmail: string, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'create_tenant_admin',
            entityType: 'tenant',
            entityId: tenantId,
            afterState: { adminEmail },
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging subscription creation
     */
    static async logSubscriptionCreation(adminId: string, subscription: any, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'create_subscription',
            entityType: 'subscription',
            entityId: subscription.id,
            afterState: subscription,
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging license assignment
     */
    static async logLicenseAssignment(adminId: string, tenantId: string, licenseTypeKey: string, quantity?: number, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'assign_license',
            entityType: 'license',
            entityId: tenantId,
            afterState: { licenseTypeKey, quantity },
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging super admin creation
     */
    static async logSuperAdminCreation(adminId: string, newAdminId: string, newAdminData: any, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'create_super_admin',
            entityType: 'SuperAdmin',
            entityId: newAdminId,
            afterState: newAdminData,
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging super admin status changes
     */
    static async logSuperAdminStatusChange(adminId: string, targetAdminId: string, oldStatus: boolean, newStatus: boolean, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: newStatus ? 'activate_super_admin' : 'deactivate_super_admin',
            entityType: 'SuperAdmin',
            entityId: targetAdminId,
            beforeState: { isActive: oldStatus },
            afterState: { isActive: newStatus },
            ipAddress,
            userAgent,
            severity: newStatus ? 'info' : 'warning',
        })
    }

    /**
     * Helper method for logging super admin password resets
     */
    static async logSuperAdminPasswordReset(adminId: string, targetAdminId: string, resetMethod: 'generated' | 'custom', ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'reset_super_admin_password',
            entityType: 'SuperAdmin',
            entityId: targetAdminId,
            afterState: {
                passwordResetBy: adminId,
                passwordResetAt: new Date(),
                resetMethod
            },
            ipAddress,
            userAgent,
            severity: 'warning',
        })
    }

    /**
     * Helper method for logging password changes
     */
    static async logPasswordChange(adminId: string, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'change_password',
            entityType: 'SuperAdmin',
            entityId: adminId,
            afterState: {
                passwordChangedAt: new Date(),
                changedBySelf: true
            },
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging email configuration changes
     */
    static async logEmailConfigurationChange(adminId: string, configId: string, changes: any, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'update_email_configuration',
            entityType: 'EmailProviderConfig',
            entityId: configId,
            afterState: changes,
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper method for logging email test attempts
     */
    static async logEmailTest(adminId: string, configId: string, testResult: any, ipAddress?: string, userAgent?: string) {
        return this.createLog({
            adminId,
            adminType: 'super_admin',
            action: 'test_email_configuration',
            entityType: 'EmailProviderConfig',
            entityId: configId,
            afterState: {
                testResult,
                testedAt: new Date()
            },
            ipAddress,
            userAgent,
            severity: testResult.success ? 'info' : 'warning',
        })
    }

    /**
     * Get comprehensive audit trail for a super admin
     */
    static async getSuperAdminAuditTrail(adminId: string, startDate?: Date, endDate?: Date) {
        const where: any = {
            OR: [
                { adminId: adminId }, // Actions performed by this admin
                { entityType: 'SuperAdmin', entityId: adminId } // Actions performed on this admin
            ]
        }

        if (startDate || endDate) {
            where.createdAt = {}
            if (startDate) where.createdAt.gte = startDate
            if (endDate) where.createdAt.lte = endDate
        }

        return prisma.auditLog.findMany({
            where,
            include: {
                admin: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: { createdAt: 'desc' },
        })
    }

    /**
     * Get security-related audit logs
     */
    static async getSecurityAuditLogs(limit: number = 50) {
        const securityActions = [
            'create_super_admin',
            'activate_super_admin',
            'deactivate_super_admin',
            'reset_super_admin_password',
            'change_password',
            'update_email_configuration'
        ]

        return prisma.auditLog.findMany({
            where: {
                action: {
                    in: securityActions
                }
            },
            include: {
                admin: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            take: limit,
            orderBy: { createdAt: 'desc' },
        })
    }
}
