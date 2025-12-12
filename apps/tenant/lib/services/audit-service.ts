import prisma from '@/lib/db'
import { Prisma } from '@prisma/client'

export interface LogActionData {
    adminId: string
    adminType: 'super_admin' | 'tenant_admin'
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
    entityType?: string
    entityId?: string
    action?: string
    severity?: string
    startDate?: Date
    endDate?: Date
    page?: number
    pageSize?: number
}

export class AuditService {
    /**
     * Log an administrative action
     */
    static async logAction(data: LogActionData) {
        const auditLog = await prisma.auditLog.create({
            data: {
                adminId: data.adminId,
                adminType: data.adminType,
                action: data.action,
                entityType: data.entityType,
                entityId: data.entityId,
                beforeState: data.beforeState ? JSON.parse(JSON.stringify(data.beforeState)) : null,
                afterState: data.afterState ? JSON.parse(JSON.stringify(data.afterState)) : null,
                ipAddress: data.ipAddress,
                userAgent: data.userAgent,
                severity: data.severity || 'info',
            },
        })

        return auditLog
    }

    /**
     * Get audit logs with filtering
     */
    static async getAuditLogs(filters: AuditLogFilters) {
        const page = filters.page || 1
        const pageSize = filters.pageSize || 50
        const skip = (page - 1) * pageSize

        const where: Prisma.AuditLogWhereInput = {}

        if (filters.adminId) {
            where.adminId = filters.adminId
        }

        if (filters.entityType) {
            where.entityType = filters.entityType
        }

        if (filters.entityId) {
            where.entityId = filters.entityId
        }

        if (filters.action) {
            where.action = { contains: filters.action, mode: 'insensitive' }
        }

        if (filters.severity) {
            where.severity = filters.severity
        }

        if (filters.startDate || filters.endDate) {
            where.createdAt = {}
            if (filters.startDate) {
                where.createdAt.gte = filters.startDate
            }
            if (filters.endDate) {
                where.createdAt.lte = filters.endDate
            }
        }

        const [logs, total] = await Promise.all([
            prisma.auditLog.findMany({
                where,
                skip,
                take: pageSize,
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
                orderBy: {
                    createdAt: 'desc',
                },
            }),
            prisma.auditLog.count({ where }),
        ])

        return {
            logs,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        }
    }

    /**
     * Export audit logs to CSV format
     */
    static async exportAuditLogs(startDate: Date, endDate: Date): Promise<string> {
        const logs = await prisma.auditLog.findMany({
            where: {
                createdAt: {
                    gte: startDate,
                    lte: endDate,
                },
            },
            include: {
                admin: {
                    select: {
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'asc',
            },
        })

        // Generate CSV
        const headers = ['Timestamp', 'Admin', 'Admin Type', 'Action', 'Entity Type', 'Entity ID', 'Severity', 'IP Address']
        const rows = logs.map((log) => [
            log.createdAt.toISOString(),
            `${log.admin.firstName} ${log.admin.lastName} (${log.admin.email})`,
            log.adminType,
            log.action,
            log.entityType,
            log.entityId,
            log.severity,
            log.ipAddress || '',
        ])

        const csv = [headers.join(','), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(','))].join('\n')

        return csv
    }

    /**
     * Flag a security event with high priority
     */
    static async flagSecurityEvent(data: Omit<LogActionData, 'severity'>) {
        return this.logAction({
            ...data,
            severity: 'critical',
        })
    }

    /**
     * Get audit log statistics
     */
    static async getAuditStats(startDate?: Date, endDate?: Date) {
        const where: Prisma.AuditLogWhereInput = {}

        if (startDate || endDate) {
            where.createdAt = {}
            if (startDate) where.createdAt.gte = startDate
            if (endDate) where.createdAt.lte = endDate
        }

        const [total, byAction, bySeverity, byEntityType] = await Promise.all([
            prisma.auditLog.count({ where }),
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
                by: ['severity'],
                where,
                _count: true,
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
            byAction: byAction.map((item) => ({
                action: item.action,
                count: item._count,
            })),
            bySeverity: bySeverity.map((item) => ({
                severity: item.severity,
                count: item._count,
            })),
            byEntityType: byEntityType.map((item) => ({
                entityType: item.entityType,
                count: item._count,
            })),
        }
    }

    /**
     * Helper to log tenant creation
     */
    static async logTenantCreation(adminId: string, tenant: any, ipAddress?: string, userAgent?: string) {
        return this.logAction({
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
     * Helper to log tenant update
     */
    static async logTenantUpdate(adminId: string, tenantId: string, before: any, after: any, ipAddress?: string, userAgent?: string) {
        return this.logAction({
            adminId,
            adminType: 'super_admin',
            action: 'update_tenant',
            entityType: 'tenant',
            entityId: tenantId,
            beforeState: before,
            afterState: after,
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper to log license assignment
     */
    static async logLicenseAssignment(
        adminId: string,
        tenantId: string,
        licenseType: string,
        ipAddress?: string,
        userAgent?: string
    ) {
        return this.logAction({
            adminId,
            adminType: 'super_admin',
            action: 'assign_license',
            entityType: 'license',
            entityId: tenantId,
            afterState: { licenseType },
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper to log subscription creation
     */
    static async logSubscriptionCreation(adminId: string, subscription: any, ipAddress?: string, userAgent?: string) {
        return this.logAction({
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
     * Helper to log tenant config update
     */
    static async logTenantConfigUpdate(adminId: string, tenantId: string, updates: any, ipAddress?: string, userAgent?: string) {
        return this.logAction({
            adminId,
            adminType: 'super_admin',
            action: 'update_tenant_config',
            entityType: 'tenant',
            entityId: tenantId,
            afterState: updates,
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }

    /**
     * Helper to log tenant status change
     */
    static async logTenantStatusChange(
        adminId: string,
        tenantId: string,
        newStatus: string,
        reason?: string,
        ipAddress?: string,
        userAgent?: string
    ) {
        return this.logAction({
            adminId,
            adminType: 'super_admin',
            action: 'update_tenant_status',
            entityType: 'tenant',
            entityId: tenantId,
            afterState: { status: newStatus, reason },
            ipAddress,
            userAgent,
            severity: 'warning',
        })
    }

    /**
     * Helper to log tenant admin creation
     */
    static async logTenantAdminCreation(adminId: string, tenantId: string, user: any, ipAddress?: string, userAgent?: string) {
        return this.logAction({
            adminId,
            adminType: 'super_admin',
            action: 'create_tenant_admin',
            entityType: 'user',
            entityId: user.id,
            afterState: { tenantId, email: user.email, name: user.name },
            ipAddress,
            userAgent,
            severity: 'info',
        })
    }
}
