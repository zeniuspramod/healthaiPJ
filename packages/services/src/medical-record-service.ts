import { ApplicationClient, ApplicationTypes } from '@healthai/database'

export interface MedicalRecordFilters {
    startDate?: Date
    endDate?: Date
    doctorId?: string
    limit?: number
    offset?: number
}

export class MedicalRecordService {
    private db: ApplicationClient
    private tenantId: string

    constructor(db: ApplicationClient, tenantId: string) {
        this.db = db
        this.tenantId = tenantId
    }

    async getRecords(patientId: string, filters: MedicalRecordFilters = {}): Promise<ApplicationTypes.MedicalRecord[]> {
        const where: any = { patientId, tenantId: this.tenantId }

        if (filters.startDate || filters.endDate) {
            where.visitDate = {}
            if (filters.startDate) where.visitDate.gte = filters.startDate
            if (filters.endDate) where.visitDate.lte = filters.endDate
        }
        if (filters.doctorId) where.doctorId = filters.doctorId

        return this.db.medicalRecord.findMany({
            where,
            include: {
                doctor: { select: { id: true, firstName: true, lastName: true, role: true } }
            },
            orderBy: { visitDate: 'desc' },
            take: filters.limit || 50,
            skip: filters.offset || 0
        })
    }

    async getPrescriptions(patientId: string, filters: { status?: string[], limit?: number, offset?: number } = {}): Promise<ApplicationTypes.PrescriptionOrder[]> {
        const where: any = { patientId, tenantId: this.tenantId }
        if (filters.status?.length) where.status = { in: filters.status }

        return this.db.prescriptionOrder.findMany({
            where,
            include: {
                doctor: { select: { id: true, firstName: true, lastName: true, role: true } }
            },
            orderBy: { prescribedDate: 'desc' },
            take: filters.limit || 50,
            skip: filters.offset || 0
        })
    }

    async getLabResults(patientId: string, filters: { status?: string[], limit?: number, offset?: number } = {}): Promise<ApplicationTypes.LabResult[]> {
        const where: any = { patientId, tenantId: this.tenantId }
        if (filters.status?.length) where.status = { in: filters.status }

        const results = await this.db.labResult.findMany({
            where,
            include: {
                labOrder: {
                    include: {
                        doctor: { select: { firstName: true, lastName: true } }
                    }
                },
                resultItems: true
            },
            orderBy: { resultDate: 'desc' },
            take: filters.limit || 50,
            skip: filters.offset || 0
        })

        // Map to include doctor flatly if needed by UI
        return results.map(r => ({ ...r, doctor: r.labOrder?.doctor })) as unknown as ApplicationTypes.LabResult[]
    }

    async getVitalSigns(patientId: string, filters: { startDate?: Date, endDate?: Date, limit?: number, offset?: number } = {}): Promise<ApplicationTypes.VitalSign[]> {
        const where: any = { patientId, tenantId: this.tenantId }
        if (filters.startDate || filters.endDate) {
            where.recordedAt = {}
            if (filters.startDate) where.recordedAt.gte = filters.startDate
            if (filters.endDate) where.recordedAt.lte = filters.endDate
        }

        return this.db.vitalSign.findMany({
            where,
            orderBy: { recordedAt: 'desc' },
            take: filters.limit || 100,
            skip: filters.offset || 0
        })
    }

    async getProfile(patientId: string): Promise<ApplicationTypes.Patient | null> {
        return this.db.patient.findUnique({
            where: { id: patientId, tenantId: this.tenantId },
            include: {
                user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true, avatar: true, isActive: true } },
                conditions: true,
                insurancePolicies: true,
                lifestyle: true,
                socialDeterminants: true
            }
        })
    }

    async searchRecords(patientId: string, searchTerm: string, limit: number = 20): Promise<ApplicationTypes.MedicalRecord[]> {
        return this.db.medicalRecord.findMany({
            where: {
                patientId,
                tenantId: this.tenantId,
                OR: [
                    { diagnosis: { contains: searchTerm, mode: 'insensitive' } },
                    { symptoms: { contains: searchTerm, mode: 'insensitive' } },
                    { notes: { contains: searchTerm, mode: 'insensitive' } },
                    { chiefComplaint: { contains: searchTerm, mode: 'insensitive' } }
                ]
            },
            include: {
                doctor: { select: { id: true, firstName: true, lastName: true, role: true } }
            },
            orderBy: { visitDate: 'desc' },
            take: limit
        })
    }
}
