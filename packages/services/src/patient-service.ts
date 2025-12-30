import { ApplicationClient } from '@healthai/database'
import { generateMRN, isMRNUnique, isValidMRNFormat } from './utils/mrn-generator'

export class PatientService {
    private db: ApplicationClient
    private tenantId: string

    constructor(db: ApplicationClient, tenantId: string) {
        this.db = db
        this.tenantId = tenantId
    }

    async createPatient(data: any, tenantName: string) {
        // 1. MRN Generation
        let mrn = data.mrn
        if (mrn) {
            if (!isValidMRNFormat(mrn)) throw new Error('Invalid MRN format')
            if (!(await isMRNUnique(this.db, mrn))) throw new Error('MRN already exists')
        } else {
            mrn = await generateMRN(this.db, this.tenantId, tenantName)
            let attempts = 0
            while (!(await isMRNUnique(this.db, mrn)) && attempts < 5) {
                mrn = await generateMRN(this.db, this.tenantId, tenantName)
                attempts++
            }
            if (attempts >= 5) throw new Error('Failed to generate unique MRN')
        }

        // 2. Destructure inputs
        const {
            conditions, insurancePolicies, consents, documents, lifestyle,
            socialDeterminants, mentalHealthAssessments, careGaps, journeyStages,
            symptomLogs, reminders, familyHistory, ...patientData
        } = data

        // 3. Create Patient
        return this.db.patient.create({
            data: {
                ...patientData,
                mrn,
                tenantId: this.tenantId,
                dateOfBirth: new Date(patientData.dateOfBirth),
                familyHistory: familyHistory ? JSON.stringify(familyHistory) : undefined,

                // Nested creates for related entities
                conditions: conditions?.length
                    ? {
                        create: conditions.map((c: any) => ({
                            ...c,
                            tenantId: this.tenantId,
                            diagnosedDate: c.diagnosedDate ? new Date(c.diagnosedDate) : undefined,
                        }))
                    }
                    : undefined,
                insurancePolicies: insurancePolicies?.length
                    ? {
                        create: insurancePolicies.map((i: any) => ({
                            ...i,
                            tenantId: this.tenantId,
                            startDate: i.startDate ? new Date(i.startDate) : undefined,
                            endDate: i.endDate ? new Date(i.endDate) : undefined,
                        }))
                    }
                    : undefined,
                consents: consents?.length
                    ? {
                        create: consents.map((c: any) => ({
                            ...c,
                            tenantId: this.tenantId,
                            grantedDate: c.grantedDate ? new Date(c.grantedDate) : new Date(),
                        }))
                    }
                    : undefined,
                documents: documents?.length
                    ? {
                        create: documents.map((d: any) => ({
                            ...d,
                            tenantId: this.tenantId,
                        }))
                    }
                    : undefined,
                lifestyle: lifestyle ? { create: lifestyle } : undefined,
                socialDeterminants: socialDeterminants ? { create: socialDeterminants } : undefined,
                mentalHealthAssessments: mentalHealthAssessments?.length
                    ? { create: mentalHealthAssessments.map((m: any) => ({ ...m, assessmentDate: new Date(m.assessmentDate) })) }
                    : undefined,
                careGaps: careGaps?.length
                    ? { create: careGaps.map((c: any) => ({ ...c, dueDate: c.dueDate ? new Date(c.dueDate) : undefined })) }
                    : undefined,
                journeyStages: journeyStages?.length
                    ? { create: journeyStages.map((j: any) => ({ ...j, startDate: new Date(j.startDate), endDate: j.endDate ? new Date(j.endDate) : undefined })) }
                    : undefined,
                symptomLogs: symptomLogs?.length
                    ? { create: symptomLogs.map((s: any) => ({ ...s, onset: new Date(s.onset) })) }
                    : undefined,
                reminders: reminders?.length
                    ? { create: reminders.map((r: any) => ({ ...r, dueDate: new Date(r.dueDate) })) }
                    : undefined,
            }
        })
    }

    async getPatients(params: { search?: string, gender?: string, bloodType?: string, page?: number, limit?: number }) {
        const { search, gender, page = 1, limit = 20 } = params
        const where: any = { tenantId: this.tenantId }

        if (search) {
            where.OR = [
                { firstName: { contains: search, mode: 'insensitive' } },
                { lastName: { contains: search, mode: 'insensitive' } },
                { mrn: { contains: search, mode: 'insensitive' } },
                { email: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search, mode: 'insensitive' } },
            ]
        }
        if (gender) where.gender = gender
        if (params.bloodType) where.bloodType = params.bloodType

        const [total, patients] = await Promise.all([
            this.db.patient.count({ where }),
            this.db.patient.findMany({
                where,
                skip: (page - 1) * limit,
                take: limit,
                orderBy: { createdAt: 'desc' }
            })
        ])

        return { patients, total, page, limit, totalPages: Math.ceil(total / limit) }
    }
}
