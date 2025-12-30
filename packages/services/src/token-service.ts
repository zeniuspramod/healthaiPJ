import { ApplicationClient } from '@healthai/database'

export class TokenService {
    private db: ApplicationClient
    private tenantId: string

    constructor(db: ApplicationClient, tenantId: string) {
        this.db = db
        this.tenantId = tenantId
    }

    /**
     * Generates a new Token for the given series (e.g. 'P', 'R')
     * Resets sequence daily.
     */
    async generateToken(series: string, patientId: string, invoiceId?: string) {
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        // 1. Find max sequence for today
        const lastToken = await this.db.queueToken.findFirst({
            where: {
                tenantId: this.tenantId,
                series: series,
                generatedAt: {
                    gte: today
                }
            },
            orderBy: {
                sequence: 'desc'
            }
        })

        const nextSequence = (lastToken?.sequence || 0) + 1
        const formattedToken = `${series}-${nextSequence}`

        // 2. Create Token
        const token = await this.db.queueToken.create({
            data: {
                tenantId: this.tenantId,
                patientId,
                invoiceId,
                series,
                sequence: nextSequence,
                tokenNumber: formattedToken,
                status: 'WAITING',
                generatedAt: new Date(),
                station: 'PENDING'
            }
        })

        return token
    }

    /**
     * Get tokens by status for display board
     */
    async getActiveTokens(departmentSeries?: string) {
        const today = new Date()
        today.setHours(0, 0, 0, 0)

        const where: any = {
            tenantId: this.tenantId,
            generatedAt: { gte: today },
            status: { in: ['WAITING', 'CALLED', 'IN_PROGRESS'] }
        }

        if (departmentSeries) {
            where.series = departmentSeries
        }

        return this.db.queueToken.findMany({
            where,
            orderBy: { generatedAt: 'asc' },
            include: {
                patient: {
                    select: { firstName: true, lastName: true, mrn: true }
                }
            }
        })
    }
}
