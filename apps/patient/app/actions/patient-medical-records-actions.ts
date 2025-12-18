'use server'

import { getTenantContext } from '@healthai/database'
import { MedicalRecordService } from '@healthai/services'
import type {
    MedicalRecord,
    PrescriptionOrder,
    LabResult,
    VitalSign,
    Patient
} from '@/lib/types'

export async function getRecentRecordsAction(
    patientId: string,
    tenantId: string,
    limit: number = 3
): Promise<MedicalRecord[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)
    const records = await service.getRecords(patientId, { limit })
    return records as unknown as MedicalRecord[]
}

export async function getMyRecordsAction(
    patientId: string,
    tenantId: string,
    limit: number = 50,
    offset: number = 0
): Promise<MedicalRecord[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)
    const records = await service.getRecords(patientId, { limit, offset })
    return records as unknown as MedicalRecord[]
}

export async function getMyPrescriptionsAction(
    patientId: string,
    tenantId: string,
    status?: string[]
): Promise<PrescriptionOrder[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)
    const prescriptions = await service.getPrescriptions(patientId, { status })
    return prescriptions as unknown as PrescriptionOrder[]
}

export async function getActivePrescriptionsAction(
    patientId: string,
    tenantId: string
): Promise<PrescriptionOrder[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)
    const prescriptions = await service.getPrescriptions(patientId, {
        status: ['pending', 'dispensed', 'partially-dispensed'],
        limit: 50
    })
    return prescriptions as unknown as PrescriptionOrder[]
}

export async function getMyLabResultsAction(
    patientId: string,
    tenantId: string,
    limit: number = 100
): Promise<LabResult[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)
    const results = await service.getLabResults(patientId, { limit })
    return results as unknown as LabResult[]
}

export async function getLatestVitalSignsAction(
    patientId: string,
    tenantId: string,
    limit: number = 1
): Promise<VitalSign[]> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)

    // Logic from previous service: filter by last 30 days
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const stats = await service.getVitalSigns(patientId, {
        startDate: thirtyDaysAgo,
        limit
    })
    return stats as unknown as VitalSign[]
}

export async function getMyProfileAction(
    patientId: string,
    tenantId: string
): Promise<Patient | null> {
    const { db } = await getTenantContext(tenantId)
    const service = new MedicalRecordService(db, tenantId)
    const profile = await service.getProfile(patientId)
    return profile as unknown as Patient | null
}
