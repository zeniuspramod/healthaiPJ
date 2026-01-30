import useSWR from 'swr'
import type { Patient } from '@/lib/types'
import type { CreatePatientInput, UpdatePatientInput } from '@/lib/validations/patient'

interface PatientsResponse {
    success: boolean
    data: Patient[]
    meta: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasMore: boolean
    }
}

interface PatientDetailResponse {
    success: boolean
    data: Patient & {
        appointments: any[]
        medicalRecords: any[]
        treatmentPlans: any[]
        surgeries: any[]
        admissions: any[]
        outpatientVisits: any[]
        invoices: any[]
        prescriptionOrders: any[]
        labOrders: any[]
        symptomLogs: any[]
        consents: any[]
        surveyResponses: any[]
        conditions: any[]
        insurancePolicies: any[]
        lifestyle: any
        socialDeterminants: any
        mentalHealthAssessments: any[]
        careGaps: any[]
        journeyStages: any[]
        reminders: any[]
        vitalSigns: any[]
        aiInsights: any[]
        documents: any[]
    }
}

const fetcher = async (url: string) => {
    const res = await fetch(url)
    const data = await res.json()
    if (!res.ok || !data.success) {
        throw new Error(data.error?.message || 'An error occurred while fetching data')
    }
    return data
}

/**
 * Hook to fetch list of patients with pagination and filtering
 */
export function usePatients(params?: {
    page?: number
    limit?: number
    search?: string
    gender?: string
    bloodType?: string
}) {
    const queryParams = new URLSearchParams()
    if (params?.page) queryParams.set('page', params.page.toString())
    if (params?.limit) queryParams.set('limit', params.limit.toString())
    if (params?.search) queryParams.set('search', params.search)
    if (params?.gender) queryParams.set('gender', params.gender)
    if (params?.bloodType) queryParams.set('bloodType', params.bloodType)

    const url = `/api/patients${queryParams.toString() ? `?${queryParams.toString()}` : ''}`

    const { data, error, isLoading, mutate } = useSWR<PatientsResponse>(url, fetcher)

    return {
        patients: data?.data || [],
        meta: data?.meta,
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Hook to fetch a single patient by ID
 */
export function usePatient(id: string | null) {
    // Use a unique key that includes the ID to ensure proper cache separation
    const key = id ? [`/api/patients/${id}`, id] : null

    console.log('🔍 usePatient called with ID:', id)
    console.log('🔑 SWR Cache Key:', key)

    const { data, error, isLoading, mutate } = useSWR<PatientDetailResponse>(
        key,
        async (cacheKey) => {
            console.log('📡 Fetcher called with cache key:', cacheKey)
            if (!id) return Promise.reject(new Error('No ID provided'))
            const url = `/api/patients/${id}`
            console.log('🌐 Fetching from URL:', url)
            const result = await fetcher(url)
            console.log('✅ Fetched patient:', result?.data?.firstName, result?.data?.lastName, 'MRN:', result?.data?.mrn)
            return result
        },
        {
            revalidateOnMount: true,
            revalidateOnFocus: false,
            revalidateOnReconnect: false,
            dedupingInterval: 0,
            keepPreviousData: false,
        }
    )

    console.log('📦 Current data in hook:', data?.data?.firstName, data?.data?.lastName, 'MRN:', data?.data?.mrn)

    return {
        patient: data?.data,
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Create a new patient
 */
export async function createPatient(patientData: CreatePatientInput) {
    const response = await fetch('/api/patients', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(patientData),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to create patient')
    }

    return response.json()
}

/**
 * Update a patient
 */
export async function updatePatient(id: string, patientData: UpdatePatientInput) {
    const response = await fetch(`/api/patients/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(patientData),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to update patient')
    }

    return response.json()
}

/**
 * Delete a patient
 */
export async function deletePatient(id: string) {
    const response = await fetch(`/api/patients/${id}`, {
        method: 'DELETE',
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to delete patient')
    }

    return response.json()
}
