import { managementDb, ManagementTypes } from '@healthai/database'

// ============================================
// TYPE DEFINITIONS
// ============================================

export interface TenantHierarchyNode {
    tenant: {
        id: string
        name: string
        type: string
        status: string
        parentTenantId: string | null
    }
    children: TenantHierarchyNode[]
    depth: number
    path: string[] // Array of tenant IDs from root to current
}

export interface CreateSpecialtyData {
    name: string
    description?: string
    code?: string // e.g., ICD-10 specialty code
}

export interface UpdateSpecialtyData {
    name?: string
    description?: string
    code?: string
}

export interface TenantSearchCriteria {
    search?: string
    organizationType?: 'hospital' | 'clinic' | 'practice' | 'diagnostic_center'
    specialtyIds?: string[]
    parentId?: string
    deploymentModel?: 'shared' | 'isolated'
    status?: string
    page?: number
    pageSize?: number
}

// ============================================
// SERVICE CLASS
// ============================================

export class TenantHierarchyService {
    /**
     * Set parent tenant for a child tenant
     * Validates against circular relationships
     */
    static async setParentTenant(childId: string, parentId: string): Promise<void> {
        // Validate both tenants exist
        const [child, parent] = await Promise.all([
            managementDb.tenant.findUnique({ where: { id: childId } }),
            managementDb.tenant.findUnique({ where: { id: parentId } }),
        ])

        if (!child) {
            throw new Error('Child tenant not found')
        }

        if (!parent) {
            throw new Error('Parent tenant not found')
        }

        // Check for circular relationship
        // A tenant cannot be its own parent
        if (childId === parentId) {
            throw new Error('A tenant cannot be its own parent')
        }

        // Check if parent is already a descendant of child (would create circular relationship)
        const isCircular = await this.wouldCreateCircularRelationship(childId, parentId)
        if (isCircular) {
            throw new Error('Cannot create circular parent-child relationship')
        }

        // Update child tenant
        await managementDb.tenant.update({
            where: { id: childId },
            data: { parentTenantId: parentId },
        })
    }

    /**
     * Remove parent tenant from a child tenant
     */
    static async removeParentTenant(childId: string): Promise<void> {
        const child = await managementDb.tenant.findUnique({
            where: { id: childId },
        })

        if (!child) {
            throw new Error('Tenant not found')
        }

        await managementDb.tenant.update({
            where: { id: childId },
            data: { parentTenantId: null },
        })
    }

    /**
     * Get all child tenants of a parent
     */
    static async getChildTenants(parentId: string) {
        const parent = await managementDb.tenant.findUnique({
            where: { id: parentId },
        })

        if (!parent) {
            throw new Error('Parent tenant not found')
        }

        const children = await managementDb.tenant.findMany({
            where: { parentTenantId: parentId },
            include: {
                specialties: {
                    include: {
                        specialty: true,
                    },
                },
                _count: {
                    select: {
                        childTenants: true,
                    },
                },
            },
            orderBy: { name: 'asc' },
        })

        return children
    }

    /**
     * Get parent tenant of a child
     */
    static async getParentTenant(childId: string) {
        const child = await managementDb.tenant.findUnique({
            where: { id: childId },
            include: {
                parentTenant: {
                    include: {
                        specialties: {
                            include: {
                                specialty: true,
                            },
                        },
                    },
                },
            },
        })

        if (!child) {
            throw new Error('Tenant not found')
        }

        return child.parentTenant
    }

    /**
     * Get full hierarchy tree starting from a root tenant
     * If no rootId provided, returns all root tenants (those without parents)
     */
    static async getHierarchyTree(rootId?: string): Promise<TenantHierarchyNode[]> {
        if (rootId) {
            // Get specific tenant and build tree from there
            const root = await managementDb.tenant.findUnique({
                where: { id: rootId },
                select: {
                    id: true,
                    name: true,
                    type: true,
                    status: true,
                    parentTenantId: true,
                },
            })

            if (!root) {
                throw new Error('Root tenant not found')
            }

            const tree = await this.buildHierarchyNode(root, 0, [root.id])
            return [tree]
        } else {
            // Get all root tenants (those without parents)
            const roots = await managementDb.tenant.findMany({
                where: { parentTenantId: null },
                select: {
                    id: true,
                    name: true,
                    type: true,
                    status: true,
                    parentTenantId: true,
                },
                orderBy: { name: 'asc' },
            })

            const trees = await Promise.all(
                roots.map((root) => this.buildHierarchyNode(root, 0, [root.id]))
            )

            return trees
        }
    }

    /**
     * Create a new specialty
     */
    static async createSpecialty(data: CreateSpecialtyData) {
        // Validate name uniqueness
        const existing = await managementDb.specialty.findUnique({
            where: { name: data.name },
        })

        if (existing) {
            throw new Error(`Specialty with name "${data.name}" already exists`)
        }

        const specialty = await managementDb.specialty.create({
            data: {
                name: data.name,
                description: data.description,
                code: data.code,
            },
        })

        return specialty
    }

    /**
     * Update an existing specialty
     */
    static async updateSpecialty(id: string, data: UpdateSpecialtyData) {
        const existing = await managementDb.specialty.findUnique({
            where: { id },
        })

        if (!existing) {
            throw new Error('Specialty not found')
        }

        // If name is being changed, check uniqueness
        if (data.name && data.name !== existing.name) {
            const nameExists = await managementDb.specialty.findUnique({
                where: { name: data.name },
            })

            if (nameExists) {
                throw new Error(`Specialty with name "${data.name}" already exists`)
            }
        }

        const updated = await managementDb.specialty.update({
            where: { id },
            data: {
                ...(data.name && { name: data.name }),
                ...(data.description !== undefined && { description: data.description }),
                ...(data.code !== undefined && { code: data.code }),
            },
        })

        return updated
    }

    /**
     * Deactivate a specialty (soft delete)
     * Preserves existing tenant associations
     */
    static async deactivateSpecialty(id: string) {
        const existing = await managementDb.specialty.findUnique({
            where: { id },
        })

        if (!existing) {
            throw new Error('Specialty not found')
        }

        const deactivated = await managementDb.specialty.update({
            where: { id },
            data: { isActive: false },
        })

        return deactivated
    }

    /**
     * List all specialties with pagination support
     */
    static async listSpecialties(
        includeInactive: boolean = false,
        page?: number,
        pageSize?: number,
        search?: string
    ) {
        const where: ManagementTypes.Prisma.SpecialtyWhereInput = {}

        if (!includeInactive) {
            where.isActive = true
        }

        // Add search filter
        if (search) {
            where.OR = [
                { name: { contains: search, mode: 'insensitive' } },
                { description: { contains: search, mode: 'insensitive' } },
                { code: { contains: search, mode: 'insensitive' } },
            ]
        }

        // If pagination parameters are provided, return paginated results
        if (page && pageSize) {
            const skip = (page - 1) * pageSize

            const [specialties, total] = await Promise.all([
                managementDb.specialty.findMany({
                    where,
                    skip,
                    take: pageSize,
                    include: {
                        _count: {
                            select: {
                                tenants: true,
                            },
                        },
                    },
                    orderBy: { name: 'asc' },
                }),
                managementDb.specialty.count({ where }),
            ])

            return {
                specialties,
                pagination: {
                    page,
                    pageSize,
                    total,
                    totalPages: Math.ceil(total / pageSize),
                },
            }
        }

        // Return all results without pagination (backward compatibility)
        const specialties = await managementDb.specialty.findMany({
            where,
            include: {
                _count: {
                    select: {
                        tenants: true,
                    },
                },
            },
            orderBy: { name: 'asc' },
        })

        return specialties
    }

    /**
     * Assign a specialty to a tenant
     */
    static async assignSpecialtyToTenant(tenantId: string, specialtyId: string): Promise<void> {
        // Validate tenant exists
        const tenant = await managementDb.tenant.findUnique({
            where: { id: tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        // Validate specialty exists and is active
        const specialty = await managementDb.specialty.findUnique({
            where: { id: specialtyId },
        })

        if (!specialty) {
            throw new Error('Specialty not found')
        }

        if (!specialty.isActive) {
            throw new Error('Cannot assign inactive specialty')
        }

        // Check if already assigned
        const existing = await managementDb.tenantSpecialty.findUnique({
            where: {
                tenantId_specialtyId: {
                    tenantId,
                    specialtyId,
                },
            },
        })

        if (existing) {
            throw new Error('Specialty is already assigned to this tenant')
        }

        // Create association
        await managementDb.tenantSpecialty.create({
            data: {
                tenantId,
                specialtyId,
            },
        })
    }

    /**
     * Remove a specialty from a tenant
     */
    static async removeSpecialtyFromTenant(tenantId: string, specialtyId: string): Promise<void> {
        const existing = await managementDb.tenantSpecialty.findUnique({
            where: {
                tenantId_specialtyId: {
                    tenantId,
                    specialtyId,
                },
            },
        })

        if (!existing) {
            throw new Error('Specialty is not assigned to this tenant')
        }

        await managementDb.tenantSpecialty.delete({
            where: {
                tenantId_specialtyId: {
                    tenantId,
                    specialtyId,
                },
            },
        })
    }

    /**
     * Get all specialties for a tenant
     */
    static async getTenantSpecialties(tenantId: string) {
        const tenant = await managementDb.tenant.findUnique({
            where: { id: tenantId },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        const tenantSpecialties = await managementDb.tenantSpecialty.findMany({
            where: { tenantId },
            include: {
                specialty: true,
            },
            orderBy: {
                specialty: {
                    name: 'asc',
                },
            },
        })

        return tenantSpecialties.map((ts) => ts.specialty)
    }

    /**
     * Search tenants with multiple criteria
     */
    static async searchTenants(criteria: TenantSearchCriteria) {
        const page = criteria.page || 1
        const pageSize = criteria.pageSize || 20
        const skip = (page - 1) * pageSize

        const where: ManagementTypes.Prisma.TenantWhereInput = {}

        // Search filter
        if (criteria.search) {
            where.OR = [
                { name: { contains: criteria.search, mode: 'insensitive' } },
                { email: { contains: criteria.search, mode: 'insensitive' } },
                { id: { contains: criteria.search, mode: 'insensitive' } },
            ]
        }

        // Organization type filter
        if (criteria.organizationType) {
            where.type = criteria.organizationType
        }

        // Status filter
        if (criteria.status) {
            where.status = criteria.status
        }

        // Parent tenant filter
        if (criteria.parentId) {
            where.parentTenantId = criteria.parentId
        }

        // Deployment model filter
        if (criteria.deploymentModel) {
            where.deploymentModel = criteria.deploymentModel
        }

        // Specialty filter
        if (criteria.specialtyIds && criteria.specialtyIds.length > 0) {
            where.specialties = {
                some: {
                    specialtyId: {
                        in: criteria.specialtyIds,
                    },
                },
            }
        }

        const [tenants, total] = await Promise.all([
            managementDb.tenant.findMany({
                where,
                skip,
                take: pageSize,
                include: {
                    specialties: {
                        include: {
                            specialty: true,
                        },
                    },
                    parentTenant: {
                        select: {
                            id: true,
                            name: true,
                        },
                    },
                    _count: {
                        select: {
                            childTenants: true,
                        },
                    },
                },
                orderBy: { name: 'asc' },
            }),
            managementDb.tenant.count({ where }),
        ])

        return {
            tenants,
            pagination: {
                page,
                pageSize,
                total,
                totalPages: Math.ceil(total / pageSize),
            },
        }
    }

    // ============================================
    // PRIVATE HELPER METHODS
    // ============================================

    /**
     * Check if setting parentId as parent of childId would create a circular relationship
     */
    private static async wouldCreateCircularRelationship(
        childId: string,
        parentId: string
    ): Promise<boolean> {
        // Walk up the parent chain from parentId
        // If we encounter childId, it would be circular
        let currentId: string | null = parentId

        while (currentId) {
            if (currentId === childId) {
                return true
            }

            const current: { parentTenantId: string | null } | null = await managementDb.tenant.findUnique({
                where: { id: currentId },
                select: { parentTenantId: true },
            })

            if (!current) {
                break
            }

            currentId = current.parentTenantId
        }

        return false
    }

    /**
     * Recursively build hierarchy node with children
     */
    private static async buildHierarchyNode(
        tenant: {
            id: string
            name: string
            type: string
            status: string
            parentTenantId: string | null
        },
        depth: number,
        path: string[]
    ): Promise<TenantHierarchyNode> {
        // Get children
        const children = await managementDb.tenant.findMany({
            where: { parentTenantId: tenant.id },
            select: {
                id: true,
                name: true,
                type: true,
                status: true,
                parentTenantId: true,
            },
            orderBy: { name: 'asc' },
        })

        // Recursively build child nodes
        const childNodes = await Promise.all(
            children.map((child) =>
                this.buildHierarchyNode(child, depth + 1, [...path, child.id])
            )
        )

        return {
            tenant,
            children: childNodes,
            depth,
            path,
        }
    }
}
