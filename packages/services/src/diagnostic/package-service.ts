/**
 * Package Management Service
 * Handles test package creation, pricing, and management
 */

import { getDiagnosticTenantContext } from '@healthai/database'

export interface CreatePackageInput {
    tenantId: string
    code: string
    name: string
    description?: string
    category: string
    testIds: string[]
    discountPercent?: number
    b2bPrice?: number
    isCorporate?: boolean
}

export interface UpdatePackageInput {
    name?: string
    description?: string
    category?: string
    testIds?: string[]
    discountPercent?: number
    b2bPrice?: number
    isActive?: boolean
}

export class PackageService {
    /**
     * Create a new test package
     */
    static async createPackage(input: CreatePackageInput) {
        const { db } = await getDiagnosticTenantContext(input.tenantId)

        // Fetch all tests to calculate pricing
        const tests = await db.labTest.findMany({
            where: {
                id: { in: input.testIds },
                tenantId: input.tenantId
            },
            select: { id: true, mrp: true }
        })

        if (tests.length !== input.testIds.length) {
            throw new Error('Some tests not found')
        }

        // Calculate individual price (sum of all test MRPs)
        const individualPrice = tests.reduce((sum, test) => sum + test.mrp, 0)

        // Calculate package price with discount
        const discountPercent = input.discountPercent || 0
        const packagePrice = individualPrice * (1 - discountPercent / 100)

        // Create package
        const testPackage = await db.testPackage.create({
            data: {
                tenantId: input.tenantId,
                code: input.code,
                name: input.name,
                description: input.description,
                category: input.category,
                mrp: packagePrice,
                individualPrice,
                discountedPrice: packagePrice,
                discountPercent,
                b2bPrice: input.b2bPrice,
                isCorporate: input.isCorporate || false,
                tests: {
                    create: input.testIds.map(testId => ({
                        testId
                    }))
                }
            },
            include: {
                tests: {
                    include: {
                        test: true
                    }
                }
            }
        })

        return testPackage
    }

    /**
     * Update an existing package
     */
    static async updatePackage(
        tenantId: string,
        packageId: string,
        input: UpdatePackageInput
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // If testIds are being updated, recalculate pricing
        let pricingUpdate = {}
        if (input.testIds) {
            const tests = await db.labTest.findMany({
                where: {
                    id: { in: input.testIds },
                    tenantId
                },
                select: { id: true, mrp: true }
            })

            const individualPrice = tests.reduce((sum, test) => sum + test.mrp, 0)
            const discountPercent = input.discountPercent ?? 0
            const packagePrice = individualPrice * (1 - discountPercent / 100)

            pricingUpdate = {
                individualPrice,
                mrp: packagePrice,
                discountedPrice: packagePrice,
                discountPercent
            }

            // Delete existing test associations
            await db.testPackageItem.deleteMany({
                where: { packageId }
            })
        }

        // Update package
        const updated = await db.testPackage.update({
            where: { id: packageId },
            data: {
                ...input,
                ...pricingUpdate,
                ...(input.testIds && {
                    tests: {
                        create: input.testIds.map(testId => ({
                            testId
                        }))
                    }
                })
            },
            include: {
                tests: {
                    include: {
                        test: true
                    }
                }
            }
        })

        return updated
    }

    /**
     * Get package by ID
     */
    static async getPackage(tenantId: string, packageId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testPackage.findUnique({
            where: { id: packageId },
            include: {
                tests: {
                    include: {
                        test: true
                    }
                }
            }
        })
    }

    /**
     * List all packages for a tenant
     */
    static async listPackages(tenantId: string, filters?: {
        category?: string
        isActive?: boolean
        isCorporate?: boolean
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testPackage.findMany({
            where: {
                tenantId,
                ...filters
            },
            include: {
                tests: {
                    include: {
                        test: {
                            select: {
                                id: true,
                                name: true,
                                code: true,
                                mrp: true
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        })
    }

    /**
     * Delete a package
     */
    static async deletePackage(tenantId: string, packageId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Soft delete by setting isActive to false
        return await db.testPackage.update({
            where: { id: packageId },
            data: { isActive: false }
        })
    }

    /**
     * Calculate package savings
     */
    static async calculateSavings(tenantId: string, packageId: string) {
        const pkg = await this.getPackage(tenantId, packageId)

        if (!pkg) {
            throw new Error('Package not found')
        }

        const savings = pkg.individualPrice - pkg.mrp
        const savingsPercent = (savings / pkg.individualPrice) * 100

        return {
            individualPrice: pkg.individualPrice,
            packagePrice: pkg.mrp,
            savings,
            savingsPercent
        }
    }
}
