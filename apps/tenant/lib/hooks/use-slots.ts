/**
 * useSlots Hook
 * Manages appointment slot data fetching
 */

import useSWR from 'swr'
import { useState } from 'react'

interface Slot {
  id: string
  tenantId: string
  doctorId: string
  date: string
  startTime: string
  endTime: string
  duration: number
  status: string
  appointmentId?: string
  createdAt: string
  updatedAt: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useSlots(doctorId: string, date: string, duration?: number) {
  const params = new URLSearchParams({
    doctorId,
    date,
    ...(duration && { duration: duration.toString() }),
  })

  const { data, error, mutate } = useSWR<{ success: boolean; slots: Slot[]; count: number }>(
    doctorId && date ? `/api/appointments/slots?${params}` : null,
    fetcher,
    {
      refreshInterval: 30000, // Refresh every 30 seconds
    }
  )

  return {
    slots: data?.slots || [],
    count: data?.count || 0,
    isLoading: !error && !data,
    isError: error,
    mutate,
  }
}

export function useGenerateSlots() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generateSlots = async (doctorId: string, startDate: string, endDate: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/appointments/slots/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ doctorId, startDate, endDate }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate slots')
      }

      return data
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate slots'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  return { generateSlots, isLoading, error }
}
