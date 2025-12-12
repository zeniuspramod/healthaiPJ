import useSWR from 'swr'
import type { Appointment, Patient, User } from '@prisma/client'

// Extended Appointment type to include relations
export type AppointmentWithRelations = Appointment & {
    patient: Patient
    doctor: User
}

interface AppointmentsResponse {
    success: boolean
    data: AppointmentWithRelations[]
    meta: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasMore: boolean
    }
}

interface AppointmentDetailResponse {
    success: boolean
    data: AppointmentWithRelations
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

/**
 * Hook to fetch list of appointments with pagination and filtering
 */
export function useAppointments(params?: {
    page?: number
    limit?: number
    status?: string
    type?: string
    startDate?: string
    endDate?: string
    patientId?: string
    doctorId?: string
}) {
    const queryParams = new URLSearchParams()
    if (params?.page) queryParams.set('page', params.page.toString())
    if (params?.limit) queryParams.set('limit', params.limit.toString())
    if (params?.status) queryParams.set('status', params.status)
    if (params?.type) queryParams.set('type', params.type)
    if (params?.startDate) queryParams.set('startDate', params.startDate)
    if (params?.endDate) queryParams.set('endDate', params.endDate)
    if (params?.patientId) queryParams.set('patientId', params.patientId)
    if (params?.doctorId) queryParams.set('doctorId', params.doctorId)

    const url = `/api/appointments${queryParams.toString() ? `?${queryParams.toString()}` : ''}`

    const { data, error, isLoading, mutate } = useSWR<AppointmentsResponse>(url, fetcher)

    return {
        appointments: data?.data || [],
        meta: data?.meta,
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Hook to fetch a single appointment by ID
 */
export function useAppointment(id: string | null) {
    const url = id ? `/api/appointments/${id}` : null

    const { data, error, isLoading, mutate } = useSWR<AppointmentDetailResponse>(url, fetcher)

    return {
        appointment: data?.data,
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Create a new appointment
 */
export async function createAppointment(appointmentData: Partial<Appointment>) {
    const response = await fetch('/api/appointments', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(appointmentData),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to create appointment')
    }

    return response.json()
}

/**
 * Update an appointment
 */
export async function updateAppointment(id: string, appointmentData: Partial<Appointment>) {
    const response = await fetch(`/api/appointments/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(appointmentData),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to update appointment')
    }

    return response.json()
}

/**
 * Delete an appointment
 */
export async function deleteAppointment(id: string) {
    const response = await fetch(`/api/appointments/${id}`, {
        method: 'DELETE',
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to delete appointment')
    }

    return response.json()
}
