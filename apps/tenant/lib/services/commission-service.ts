import { getDbClient } from "@/lib/db-client"

export class CommissionService {
    /**
     * Calculate commission for a specific line item (test or package)
     * Hierarchy:
     * 1. Specific Rule for Provider + Specific Test/Package
     * 2. Specific Rule for Provider (Universal)
     * 3. Global Rule for Test/Package
     * 4. Global Rule (Universal)
     */
    static async calculateCommission(
        tenantId: string,
        providerId: string,
        amount: number,
        itemId?: string, // testId or packageId
        itemType: 'TEST' | 'PACKAGE' = 'TEST'
    ): Promise<number | null> {
        const db = await getDbClient()
        // Fetch all applicable rules
        const rules = await db.commissionRule.findMany({
            where: {
                tenantId,
                OR: [
                    { referringProviderId: providerId }, // Provider specific
                    { referringProviderId: null }        // Global
                ],
                AND: [
                    {
                        OR: [
                            { testId: itemType === 'TEST' ? itemId : undefined },
                            { packageId: itemType === 'PACKAGE' ? itemId : undefined },
                            { testId: null, packageId: null } // Universal
                        ]
                    }
                ]
            },
            orderBy: [
                // Prioritize specific provider over global, and specific item over universal
                { referringProviderId: 'asc' }, // null (Global) last? No, 'asc' puts null first usually in JS sort but Prisma?
                // Let's sort in code to be safe or use precise logic
            ]
        })

        // Sort rules by specificity in memory to be safe:
        // Priority 1: Provider + Specific Item
        // Priority 2: Provider + Universal
        // Priority 3: Global + Specific Item
        // Priority 4: Global + Universal
        const sortedRules = rules.sort((a: any, b: any) => {
            const scoreA = (a.referringProviderId ? 4 : 0) + ((a.testId || a.packageId) ? 2 : 0)
            const scoreB = (b.referringProviderId ? 4 : 0) + ((b.testId || b.packageId) ? 2 : 0)
            return scoreB - scoreA // Descending score
        })

        const bestRule = sortedRules[0]

        if (!bestRule) return null

        if (bestRule.type === 'PERCENTAGE') {
            return (amount * bestRule.value) / 100
        } else {
            return bestRule.value // FIXED
        }
    }

    /**
     * Record commission to ledger
     */
    static async recordCommission(
        tenantId: string,
        providerId: string,
        invoiceId: string,
        amount: number,
        itemDescription: string
    ) {
        if (amount <= 0) return

        const db = await getDbClient()
        await db.commissionLedger.create({
            data: {
                tenantId,
                referringProviderId: providerId,
                invoiceId,
                amount,
                status: 'PENDING',
                notes: `Commission for ${itemDescription}`
            }
        })
    }

    /**
     * Process an entire order to calculate and record commissions
     */
    static async processOrderCommissions(
        tenantId: string,
        providerId: string,
        invoiceId: string,
        items: { id: string; type: 'TEST' | 'PACKAGE'; price: number; name: string }[]
    ) {
        for (const item of items) {
            const commissionAmount = await this.calculateCommission(
                tenantId,
                providerId,
                item.price,
                item.id,
                item.type
            )

            if (commissionAmount && commissionAmount > 0) {
                await this.recordCommission(
                    tenantId,
                    providerId,
                    invoiceId,
                    commissionAmount,
                    item.name
                )
            }
        }
    }
}
