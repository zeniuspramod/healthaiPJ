import useSWR from "swr"
import { CreateReferralInput, UpdateReferralInput } from "@/lib/validations/referral"

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useReferrals(filters?: {
    status?: string
    patientId?: string
    priority?: string
}) {
    const params = new URLSearchParams()
    if (filters?.status) params.append("status", filters.status)
    if (filters?.patientId) params.append("patientId", filters.patientId)
    if (filters?.priority) params.append("priority", filters.priority)

    const url = `/api/referrals${params.toString() ? `?${params.toString()}` : ""}`

    const { data, error, isLoading, mutate } = useSWR(url, fetcher)

    return {
        referrals: data,
        isLoading,
        isError: error,
        mutate,
    }
}

export function useReferral(id: string | null) {
    const { data, error, isLoading, mutate } = useSWR(
        id ? `/api/referrals/${id}` : null,
        fetcher
    )

    return {
        referral: data,
        isLoading,
        isError: error,
        mutate,
    }
}

export async function createReferral(data: CreateReferralInput) {
    const response = await fetch("/api/referrals", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create referral")
    }

    return response.json()
}

export async function updateReferral(id: string, data: UpdateReferralInput) {
    const response = await fetch(`/api/referrals/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to update referral")
    }

    return response.json()
}

export async function deleteReferral(id: string) {
    const response = await fetch(`/api/referrals/${id}`, {
        method: "DELETE",
    })

    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete referral")
    }

    return response.json()
}
