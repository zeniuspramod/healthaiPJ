import useSWR from 'swr'
import type { ApplicationTypes } from '@healthai/database'
type StaffMember = ApplicationTypes.StaffMember
type User = ApplicationTypes.User

// Extended Staff type to include user details
export type StaffWithUser = StaffMember & {
    user?: User | null
}

interface StaffResponse {
    success: boolean
    data: StaffWithUser[]
    meta: {
        page: number
        limit: number
        total: number
        totalPages: number
        hasMore: boolean
    }
}

interface StaffDetailResponse {
    success: boolean
    data: StaffWithUser
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

/**
 * Hook to fetch list of staff members with pagination and filtering
 */
export function useStaff(params?: {
    page?: number
    limit?: number
    search?: string
    department?: string
    role?: string
    employmentType?: string
    isActive?: boolean
}) {
    const queryParams = new URLSearchParams()
    if (params?.page) queryParams.set('page', params.page.toString())
    if (params?.limit) queryParams.set('limit', params.limit.toString())
    if (params?.search) queryParams.set('search', params.search)
    if (params?.department && params.department !== 'all') queryParams.set('department', params.department)
    if (params?.role && params.role !== 'all') queryParams.set('role', params.role)
    if (params?.employmentType && params.employmentType !== 'all') queryParams.set('employmentType', params.employmentType)
    if (params?.isActive !== undefined) queryParams.set('isActive', params.isActive.toString())

    const url = `/api/staff${queryParams.toString() ? `?${queryParams.toString()}` : ''}`

    const { data, error, isLoading, mutate } = useSWR<StaffResponse>(url, fetcher)

    return {
        staff: data?.data || [],
        meta: data?.meta,
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Hook to fetch a single staff member by ID
 */
export function useStaffMember(id: string | null) {
    const url = id ? `/api/staff/${id}` : null

    const { data, error, isLoading, mutate } = useSWR<StaffDetailResponse>(url, fetcher)

    return {
        staffMember: data?.data,
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Create a new staff member
 */
export async function createStaff(staffData: any) {
    console.log("=== createStaff called with data ===", JSON.stringify(staffData, null, 2))
    
    const response = await fetch('/api/staff', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(staffData),
    })

    console.log("API Response status:", response.status)
    
    if (!response.ok) {
        const error = await response.json()
        console.log("API Error response:", JSON.stringify(error, null, 2))
        throw new Error(error.error?.message || error.message || 'Failed to create staff member')
    }

    const result = await response.json()
    console.log("API Success response:", JSON.stringify(result, null, 2))
    return result
}

/**
 * Update a staff member
 */
export async function updateStaff(id: string, staffData: any) {
    const response = await fetch(`/api/staff/${id}`, {
        method: 'PUT',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(staffData),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to update staff member')
    }

    return response.json()
}

/**
 * Delete a staff member
 */
export async function deleteStaff(id: string) {
    const response = await fetch(`/api/staff/${id}`, {
        method: 'DELETE',
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to delete staff member')
    }

    return response.json()
}
