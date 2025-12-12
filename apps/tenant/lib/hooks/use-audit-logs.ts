import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface AuditLog {
    id: string
    adminId: string
    adminType: string
    action: string
    entityType: string
    entityId: string
    beforeState: any
    afterState: any
    ipAddress: string | null
    userAgent: string | null
    severity: string
    createdAt: string
    admin: {
        id: string
        email: string
        firstName: string
        lastName: string
    }
}

interface AuditLogFilters {
    adminId?: string
    entityType?: string
    entityId?: string
    action?: string
    severity?: string
    startDate?: string
    endDate?: string
    page?: number
    pageSize?: number
}

interface AuditLogsResponse {
    logs: AuditLog[]
    pagination: {
        page: number
        pageSize: number
        total: number
        totalPages: number
    }
}

export function useAuditLogs(filters: AuditLogFilters = {}) {
    const params = new URLSearchParams()

    Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            params.append(key, String(value))
        }
    })

    const queryString = params.toString()
    const url = queryString ? `/api/super-admin/audit-logs?${queryString}` : '/api/super-admin/audit-logs'

    const { data, error, isLoading, mutate } = useSWR<AuditLogsResponse>(url, fetcher)

    return {
        logs: data?.logs || [],
        pagination: data?.pagination,
        isLoading,
        isError: error,
        mutate,
    }
}
