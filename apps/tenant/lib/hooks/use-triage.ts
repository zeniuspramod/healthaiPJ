import useSWR from "swr"
import { fetcher } from "@/lib/utils"

export interface TriageAssessment {
    id: string
    patientId: string
    arrivalTime: string
    chiefComplaint: string
    triageLevel: number
    painLevel?: number
    consciousLevel?: string
    status: "waiting" | "in-progress" | "completed" | "cancelled"
    assignedDoctor?: string
    waitTime: number
    temperature?: number
    bloodPressure?: string
    heartRate?: number
    respiratoryRate?: number
    oxygenSaturation?: number
    notes?: string
    patient: {
        id: string
        firstName: string
        lastName: string
        dateOfBirth: string
        gender: string
        mrn: string
    }
}

export function useTriageQueue() {
    const { data, error, isLoading, mutate } = useSWR<TriageAssessment[]>(
        "/api/triage?status=waiting",
        fetcher,
        {
            refreshInterval: 30000, // Poll every 30 seconds
        }
    )

    return {
        queue: data || [],
        isLoading,
        isError: error,
        mutate,
    }
}

export function useTriageAssessment(id: string | null) {
    const { data, error, isLoading, mutate } = useSWR<TriageAssessment>(
        id ? `/api/triage/${id}` : null,
        fetcher
    )

    return {
        assessment: data,
        isLoading,
        isError: error,
        mutate,
    }
}

export async function createTriageAssessment(data: Partial<TriageAssessment>) {
    const response = await fetch("/api/triage", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })

    if (!response.ok) {
        throw new Error("Failed to create triage assessment")
    }

    return response.json()
}

export async function updateTriageAssessment(id: string, data: Partial<TriageAssessment>) {
    const response = await fetch(`/api/triage/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    })

    if (!response.ok) {
        throw new Error("Failed to update triage assessment")
    }

    return response.json()
}
