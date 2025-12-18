import useSWR from "swr"
import { CreateOperationTheaterInput, UpdateOperationTheaterInput } from "@/lib/validations/operation-theater"
const fetcher = (url: string) => fetch(url).then((res) => res.json())
export function useOperationTheaters(status?: string) {
    const url = status ? `/api/operation-theaters?status=${status}` : "/api/operation-theaters"
    const { data, error, isLoading, mutate } = useSWR(url, fetcher)
    return {
        theaters: data,
        isLoading,
        isError: error,
        mutate,
    }
}
export function useOperationTheater(id: string | null) {
    const { data, error, isLoading, mutate } = useSWR(
        id ? `/api/operation-theaters/${id}` : null,
        fetcher
    )
    return {
        theater: data,
        isLoading,
        isError: error,
        mutate,
    }
}
export async function createOperationTheater(data: CreateOperationTheaterInput) {
    const response = await fetch("/api/operation-theaters", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })
    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to create operation theater")
    }
    return response.json()
}
export async function updateOperationTheater(id: string, data: UpdateOperationTheaterInput) {
    const response = await fetch(`/api/operation-theaters/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })
    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to update operation theater")
    }
    return response.json()
}
export async function deleteOperationTheater(id: string) {
    const response = await fetch(`/api/operation-theaters/${id}`, {
        method: "DELETE",
    })
    if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete operation theater")
    }
    return response.json()
}