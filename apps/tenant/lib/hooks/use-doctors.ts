import useSWR from 'swr'


const fetcher = (url: string) => fetch(url).then((res) => res.json())

export interface DoctorBasic {
    id: string
    firstName: string
    lastName: string
    email: string
    specialization?: string
}

export function useDoctors() {
    const { data, error, isLoading, mutate } = useSWR<{ data: DoctorBasic[] }>(
        '/api/doctors',
        fetcher
    )

    return {
        doctors: data?.data || [],
        isLoading,
        isError: error,
        mutate,
    }
}
