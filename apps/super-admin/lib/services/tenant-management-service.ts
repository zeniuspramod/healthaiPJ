import { prisma } from '@/lib/db'

export interface CreateTenantData {
  name: string
  type: 'hospital' | 'clinic' | 'practice'
  email: string
  phone: string
  primaryContactName?: string
  primaryContactEmail?: string
  primaryContactPhone?: string
  primaryContactTitle?: string
  adminContactName?: string
  adminContactEmail?: string
  adminContactPhone?: string
  adminContactTitle?: string
  billingContactName?: string
  billingContactEmail?: string
  billingContactPhone?: string
  billingContactTitle?: string
  street?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  maxUsers?: number
  storageQuotaMB?: number
  apiRateLimit?: number
  parentTenantId?: string
  deploymentModel?: 'shared' | 'isolated'
  specialtyIds?: string[]
}

export interface UpdateTenantData {
  name?: string
  type?: string
  email?: string
  phone?: string
  status?: string
  maxUsers?: number
  storageQuotaMB?: number
  apiRateLimit?: number
  parentTenantId?: string | null
}

export interface TenantSearchCriteria {
  search?: string
  type?: string
  status?: string
  page?: number
  pageSize?: number
}

export class TenantManagementService {
  /**
   * Create a new tenant
   */
  static async createTenant(data: CreateTenantData, adminId: string) {
    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(data.email)) {
      throw new Error('Invalid email format')
    }

    // Check if email already exists
    const existingTenant = await prisma.tenant.findUnique({
      where: { email: data.email },
    })

    if (existingTenant) {
      throw new Error('A tenant with this email already exists')
    }

    // Create tenant
    const tenant = await prisma.tenant.create({
      data: {
        name: data.name,
        type: data.type,
        email: data.email,
        phone: data.phone,
        primaryContactName: data.primaryContactName,
        primaryContactEmail: data.primaryContactEmail,
        primaryContactPhone: data.primaryContactPhone,
        primaryContactTitle: data.primaryContactTitle,
        adminContactName: data.adminContactName,
        adminContactEmail: data.adminContactEmail,
        adminContactPhone: data.adminContactPhone,
        adminContactTitle: data.adminContactTitle,
        billingContactName: data.billingContactName,
        billingContactEmail: data.billingContactEmail,
        billingContactPhone: data.billingContactPhone,
        billingContactTitle: data.billingContactTitle,
        street: data.street,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        country: data.country || 'USA',
        maxUsers: data.maxUsers || 10,
        storageQuotaMB: data.storageQuotaMB || 1000,
        apiRateLimit: data.apiRateLimit || 1000,
        parentTenantId: data.parentTenantId,
        deploymentModel: data.deploymentModel || 'shared',
        status: 'trial',
      },
    })

    // Assign specialties if provided
    if (data.specialtyIds && data.specialtyIds.length > 0) {
      await prisma.tenantSpecialty.createMany({
        data: data.specialtyIds.map((specialtyId) => ({
          tenantId: tenant.id,
          specialtyId,
        })),
      })
    }

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'create_tenant',
        entityType: 'tenant',
        entityId: tenant.id,
        afterState: tenant,
        severity: 'info',
      },
    })

    return tenant
  }

  /**
   * Update tenant
   */
  static async updateTenant(tenantId: string, data: UpdateTenantData, adminId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    const beforeState = tenant

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data,
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'update_tenant',
        entityType: 'tenant',
        entityId: tenantId,
        beforeState,
        afterState: updatedTenant,
        severity: 'info',
      },
    })

    return updatedTenant
  }

  /**
   * Suspend tenant
   */
  static async suspendTenant(tenantId: string, reason: string, adminId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: { status: 'suspended' },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'suspend_tenant',
        entityType: 'tenant',
        entityId: tenantId,
        beforeState: tenant,
        afterState: { ...updatedTenant, suspensionReason: reason },
        severity: 'warning',
      },
    })

    return updatedTenant
  }

  /**
   * Activate tenant
   */
  static async activateTenant(tenantId: string, adminId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    const updatedTenant = await prisma.tenant.update({
      where: { id: tenantId },
      data: { status: 'active' },
    })

    // Log the action
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'activate_tenant',
        entityType: 'tenant',
        entityId: tenantId,
        beforeState: tenant,
        afterState: updatedTenant,
        severity: 'info',
      },
    })

    return updatedTenant
  }

  /**
   * Delete tenant
   */
  static async deleteTenant(tenantId: string, adminId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    // Log the action before deletion
    await prisma.auditLog.create({
      data: {
        adminId,
        adminType: 'super_admin',
        action: 'delete_tenant',
        entityType: 'tenant',
        entityId: tenantId,
        beforeState: tenant,
        severity: 'critical',
      },
    })

    await prisma.tenant.delete({
      where: { id: tenantId },
    })

    return { success: true }
  }

  /**
   * Get tenant by ID
   */
  static async getTenant(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
      include: {
        subscriptions: true,
        metrics: true,
        specialties: {
          include: {
            specialty: true,
          },
        },
        integrationAssignments: {
          include: {
            template: true,
          },
        },
      },
    })

    if (!tenant) {
      throw new Error('Tenant not found')
    }

    return tenant
  }

  /**
   * List tenants with filters
   */
  static async listTenants(criteria: TenantSearchCriteria = {}) {
    const { search, type, status, page = 1, pageSize = 20 } = criteria

    const where: any = {}

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (type) {
      where.type = type
    }

    if (status) {
      where.status = status
    }

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        include: {
          subscriptions: {
            where: { status: 'active' },
            take: 1,
          },
          metrics: true,
        },
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.tenant.count({ where }),
    ])

    return {
      tenants,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    }
  }

  /**
   * Provision tenant instance (call Tenant Portal API)
   */
  static async provisionTenantInstance(tenantId: string, config: any) {
    // This would call the Tenant Portal API to provision the tenant
    // For now, just a placeholder
    console.log(`Provisioning tenant ${tenantId} with config:`, config)
    return { success: true }
  }
}
