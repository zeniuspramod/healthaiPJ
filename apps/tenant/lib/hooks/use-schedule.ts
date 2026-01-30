/**
 * useSchedule Hook
 * Manages doctor schedule data fetching and mutations
 */

import useSWR from 'swr'
import { useState } from 'react'

interface ScheduleInput {
  dayOfWeek: number
  startTime: string
  endTime: string
  slotDuration: number
  bufferTime?: number
  breakStartTime?: string
  breakEndTime?: string
  isActive?: boolean
}

interface Schedule extends ScheduleInput {
  id: string
  tenantId: string
  doctorId: string
  effectiveFrom: string
  effectiveUntil?: string
  createdAt: string
  updatedAt: string
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function useSchedule(doctorId: string) {
  const { data, error, mutate } = useSWR<{ success: boolean; schedules: Schedule[] }>(
    doctorId ? `/api/doctors/${doctorId}/schedule` : null,
    fetcher
  )

  return {
    schedules: data?.schedules || [],
    isLoading: !error && !data,
    isError: error,
    mutate,
  }
}

export function useUpdateSchedule() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const updateSchedule = async (doctorId: string, schedules: ScheduleInput[]) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/doctors/${doctorId}/schedule`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ schedules }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update schedule')
      }

      return data
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update schedule'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  return { updateSchedule, isLoading, error }
}
