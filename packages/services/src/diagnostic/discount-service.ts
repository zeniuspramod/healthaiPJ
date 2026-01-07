/**
 * Discount Management Service
 * Handles discount creation, validation, and application
 */

import { getDiagnosticTenantContext, DiagnosticTypes } from '@healthai/database'

export interface CreateDiscountInput {
    tenantId: string
    name: string
    code: string
    type: 'PERCENTAGE' | 'FLAT' | 'PACKAGE' | 'REFERRAL' | 'SEASONAL'
    value: number
    minOrderValue?: number
    applicableTests?: string[] // Test IDs or ["ALL"]
    validFrom: Date
    validTo: Date
    maxUsagePerPatient?: number
}

export interface ApplyDiscountInput {
    tenantId: string
    orderId: string
    patientId: string
    orderAmount: number
    testIds: string[]
}

export class DiscountService {
    /**
     * Create a new discount
     */
    static async createDiscount(input: CreateDiscountInput) {
        const { db } = await getDiagnosticTenantContext(input.tenantId)

        return await db.discount.create({
            data: {
                tenantId: input.tenantId,
                name: input.name,
                code: input.code.toUpperCase(), // Ensure uppercase
                type: input.type,
                value: input.value,
                minOrderValue: input.minOrderValue,
                applicableTests: input.applicableTests || ['ALL'],
                validFrom: input.validFrom,
                validTo: input.validTo,
                maxUsagePerPatient: input.maxUsagePerPatient
            }
        })
    }

    /**
     * Validate a discount code
     */
    static async validateDiscount(
        tenantId: string,
        code: string,
        orderAmount: number,
        testIds: string[] = []
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)
        const now = new Date()

        const discount = await db.discount.findFirst({
            where: {
                tenantId,
                code: code.toUpperCase(),
                isActive: true,
                validFrom: { lte: now },
                validTo: { gte: now }
            }
        })

        if (!discount) {
            return { valid: false, message: 'Invalid or expired discount code' }
        }

        // Check minimum order value
        if (discount.minOrderValue && orderAmount < discount.minOrderValue) {
            return {
                valid: false,
                message: `Minimum order value of ₹${discount.minOrderValue} required`
            }
        }

        // Check test applicability
        if (!discount.applicableTests.includes('ALL')) {
            const hasApplicableTest = testIds.some(testId =>
                discount.applicableTests.includes(testId)
            )
            if (!hasApplicableTest) {
                return {
                    valid: false,
                    message: 'Discount not applicable for selected tests'
                }
            }
        }

        // Calculate potential savings
        const discountAmount = this.calculateDiscountAmount(discount, orderAmount)

        return {
            valid: true,
            code: discount.code,
            name: discount.name,
            type: discount.type,
            value: discount.value,
            discountAmount
        }
    }

    /**
     * Get applicable discounts for an order
     */
    static async getApplicableDiscounts(input: ApplyDiscountInput) {
        const { db } = await getDiagnosticTenantContext(input.tenantId)

        const now = new Date()

        // Fetch all active discounts
        const discounts = await db.discount.findMany({
            where: {
                tenantId: input.tenantId,
                isActive: true,
                validFrom: { lte: now },
                validTo: { gte: now }
            }
        })

        // Filter applicable discounts
        const applicable = []

        for (const discount of discounts) {
            // Check minimum order value
            if (discount.minOrderValue && input.orderAmount < discount.minOrderValue) {
                continue
            }

            // Check test applicability
            if (!discount.applicableTests.includes('ALL')) {
                const hasApplicableTest = input.testIds.some(testId =>
                    discount.applicableTests.includes(testId)
                )
                if (!hasApplicableTest) {
                    continue
                }
            }

            // Check usage limit
            if (discount.maxUsagePerPatient) {
                const usageCount = await db.discountApplication.count({
                    where: {
                        discountId: discount.id,
                        patientId: input.patientId
                    }
                })

                if (usageCount >= discount.maxUsagePerPatient) {
                    continue
                }
            }

            applicable.push(discount)
        }

        return applicable
    }

    /**
     * Calculate discount amount
     */
    static calculateDiscountAmount(
        discount: { type: string; value: number },
        orderAmount: number
    ): number {
        switch (discount.type) {
            case 'PERCENTAGE':
                return (orderAmount * discount.value) / 100
            case 'FLAT':
                return Math.min(discount.value, orderAmount)
            default:
                return 0
        }
    }

    /**
     * Apply best discount to an order
     */
    static async applyBestDiscount(input: ApplyDiscountInput) {
        const applicableDiscounts = await this.getApplicableDiscounts(input)

        if (applicableDiscounts.length === 0) {
            return null
        }

        // Calculate savings for each discount
        const discountsWithSavings = applicableDiscounts.map(discount => ({
            discount,
            savings: this.calculateDiscountAmount(discount, input.orderAmount)
        }))

        // Sort by savings (highest first)
        discountsWithSavings.sort((a, b) => b.savings - a.savings)

        const best = discountsWithSavings[0]

        // Apply the discount
        const { db } = await getDiagnosticTenantContext(input.tenantId)

        await db.discountApplication.create({
            data: {
                discountId: best.discount.id,
                orderId: input.orderId,
                patientId: input.patientId,
                amountSaved: best.savings
            }
        })

        return {
            discount: best.discount,
            amountSaved: best.savings,
            finalAmount: input.orderAmount - best.savings
        }
    }

    /**
     * List all discounts
     */
    static async listDiscounts(tenantId: string, filters?: {
        isActive?: boolean
        type?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.discount.findMany({
            where: {
                tenantId,
                isActive: filters?.isActive,
                type: filters?.type ? (filters.type as unknown as DiagnosticTypes.DiscountType) : undefined
            },
            include: {
                applications: {
                    take: 5,
                    orderBy: { appliedAt: 'desc' }
                }
            },
            orderBy: { createdAt: 'desc' }
        })
    }

    /**
     * Update discount
     */
    static async updateDiscount(
        tenantId: string,
        discountId: string,
        updates: Partial<CreateDiscountInput>
    ) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const data: any = { ...updates }
        if (data.code) {
            data.code = data.code.toUpperCase()
        }

        return await db.discount.update({
            where: { id: discountId },
            data: data
        })
    }

    /**
     * Deactivate discount
     */
    static async deactivateDiscount(tenantId: string, discountId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.discount.update({
            where: { id: discountId },
            data: { isActive: false }
        })
    }
}
