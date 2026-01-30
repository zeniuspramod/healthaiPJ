/**
 * usePayment Hook
 * Manages payment data fetching and mutations
 */

import useSWR from 'swr'
import { useState } from 'react'

interface Payment {
  id: string
  tenantId: string
  appointmentId: string
  amount: number
  paidAmount: number
  balanceAmount: number
  paymentMethod: string
  paymentStatus: string
  transactionId?: string
  transactionDate?: string
  consultationFee: number
  registrationFee: number
  additionalCharges: number
  discount: number
  receiptNumber?: string
  createdAt: string
  updatedAt: string
}

interface PaymentStatus {
  appointmentId: string
  totalAmount: number
  paidAmount: number
  balanceAmount: number
  status: string
  payments: Payment[]
}

const fetcher = (url: string) => fetch(url).then((res) => res.json())

export function usePayment(appointmentId: string) {
  const { data, error, mutate } = useSWR<PaymentStatus>(
    appointmentId ? `/api/appointments/${appointmentId}/payment` : null,
    fetcher
  )

  return {
    paymentStatus: data,
    isLoading: !error && !data,
    isError: error,
    mutate,
  }
}

export function useRecordPayment() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const recordPayment = async (appointmentId: string, paymentData: any) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/appointments/${appointmentId}/payment`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(paymentData),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to record payment')
      }

      return data
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to record payment'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  return { recordPayment, isLoading, error }
}

export function useProcessRefund() {
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const processRefund = async (appointmentId: string, paymentId: string, amount: number, reason: string) => {
    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/appointments/${appointmentId}/payment/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ paymentId, amount, reason }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Failed to process refund')
      }

      return data
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to process refund'
      setError(message)
      throw err
    } finally {
      setIsLoading(false)
    }
  }

  return { processRefund, isLoading, error }
}
