import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then((res) => res.json())

interface LicenseType {
    id: string
    key: string
    name: string
    description: string | null
    category: string
    hasQuantity: boolean
    isActive: boolean
    createdAt: string
    updatedAt: string
}

interface LicenseUsage {
    licenseTypeKey: string
    licenseTypeName: string
    tenantCount: number
    totalQuantity: number | null
    usedQuantity: number | null
}

interface LicenseCatalogResponse {
    licenseTypes: LicenseType[]
}

export function useLicenses() {
    const { data: catalogData, error: licensesError, isLoading: licensesLoading, mutate } = useSWR<LicenseCatalogResponse>(
        '/api/super-admin/licenses/catalog',
        fetcher
    )

    const { data: usage, error: usageError, isLoading: usageLoading } = useSWR<LicenseUsage[]>(
        '/api/super-admin/licenses/usage',
        fetcher
    )

    return {
        licenses: catalogData?.licenseTypes || [],
        usage,
        isLoading: licensesLoading || usageLoading,
        isError: licensesError || usageError,
        mutate,
    }
}
