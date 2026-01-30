import useSWR from 'swr'

interface Department {
    id: string
    name: string
    head: string
    location: string
}

interface DepartmentsResponse {
    success: boolean
    data: Department[]
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

/**
 * Hook to fetch list of departments
 */
export function useDepartments() {
    const { data, error, isLoading, mutate } = useSWR<DepartmentsResponse>('/api/departments', fetcher)

    return {
        departments: data?.data || [],
        isLoading,
        isError: error,
        mutate,
    }
}

/**
 * Create a new department
 */
export async function createDepartment(departmentData: {
    name: string
    head?: string
    phone?: string
    email?: string
    location?: string
}) {
    const response = await fetch('/api/departments', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(departmentData),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || 'Failed to create department')
    }

    return response.json()
}
