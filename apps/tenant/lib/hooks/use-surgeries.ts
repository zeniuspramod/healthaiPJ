import useSWR from "swr"
import { CreateSurgeryInput, UpdateSurgeryInput } from "@/lib/validations/surgery"
const fetcher = (url: string) => fetch(url).then((res) => res.json())
export function useSurgeries(filters?: {
    status?: string
    surgeonId?: string
    date?: string
}) {
    const params = new URLSearchParams()
    if (filters?.status) params.append("status", filters.status)
    if (filters?.surgeonId) params.append("surgeonId", filters.surgeonId)
    if (filters?.date) params.append("date", filters.date)
    const url = `/api/surgeries${params.toString() ? `?${params.toString()}` : ""}`
    const { data, error, isLoading, mutate } = useSWR(url, fetcher)
    return {
        surgeries: data,
        isLoading,
        isError: error,
        mutate,
    }
}
export function useSurgery(id: string | null) {
    const { data, error, isLoading, mutate } = useSWR(
        id ? `/api/surgeries/${id}` : null,
        fetcher
    )
    return {
        surgery: data,
        isLoading,
        isError: error,
        mutate,
    }
}
export async function createSurgery(data: CreateSurgeryInput) {
    const response = await fetch("/api/surgeries", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })
    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create surgery")
    }
    return response.json()
}
export async function updateSurgery(id: string, data: UpdateSurgeryInput) {
    const response = await fetch(`/api/surgeries/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })
    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to update surgery")
    }
    return response.json()
}
export async function deleteSurgery(id: string) {
    const response = await fetch(`/api/surgeries/${id}`, {
        method: "DELETE",
    })
    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete surgery")
    }
    return response.json()
}