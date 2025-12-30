import { ApplicationClient } from '@healthai/database'

export class RateListService {
    private db: ApplicationClient
    private tenantId: string

    constructor(db: ApplicationClient, tenantId: string) {
        this.db = db
        this.tenantId = tenantId
    }

    /**
     * Get all active rate lists
     */
    async getRateLists() {
        return this.db.rateList.findMany({
            where: {
                tenantId: this.tenantId,
                isActive: true
            },
            orderBy: { name: 'asc' }
        })
    }

    /**
     * Get effective price map for a specific rate list
     * Returns a map of itemId -> price
     */
    async getEffectivePrices(rateListId: string) {
        const rateList = await this.db.rateList.findUnique({
            where: { id: rateListId, tenantId: this.tenantId },
            include: { items: true }
        })

        if (!rateList) return new Map<string, number>()

        const priceMap = new Map<string, number>()
        rateList.items.forEach(item => {
            priceMap.set(item.itemId, item.price)
        })
        return priceMap
    }
}
