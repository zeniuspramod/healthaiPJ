/**
 * Appointment Payment API
 * Manages payment for appointments
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { paymentService } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const paymentSchema = z.object({
  amount: z.number().min(0),
  paidAmount: z.number().min(0),
  paymentMethod: z.enum(['cash', 'card', 'upi', 'insurance', 'online']),
  transactionId: z.string().optional(),
  consultationFee: z.number().min(0),
  registrationFee: z.number().min(0).optional(),
  additionalCharges: z.number().min(0).optional(),
  discount: z.number().min(0).optional(),
  insuranceClaimed: z.boolean().optional(),
  insuranceAmount: z.number().min(0).optional(),
  notes: z.string().optional(),
})

/**
 * GET /api/appointments/[id]/payment
 * Get payment details for appointment
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: appointmentId } = await params

    const paymentStatus = await paymentService.getPaymentStatus(appointmentId)

    return NextResponse.json({
      success: true,
      ...paymentStatus,
    })
  } catch (error) {
    console.error('Error fetching payment:', error)
    return NextResponse.json(
      { error: 'Failed to fetch payment details' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/appointments/[id]/payment
 * Record payment for appointment
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { id: appointmentId } = await params
    const body = await request.json()
    const validated = paymentSchema.parse(body)

    const tenantId = (session.user as any).tenantId
    const userId = (session.user as any).id

    const payment = await paymentService.recordPayment(
      tenantId,
      appointmentId,
      {
        ...validated,
        createdBy: userId,
      }
    )

    return NextResponse.json({
      success: true,
      payment,
      receiptNumber: payment.receiptNumber,
      message: 'Payment recorded successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error recording payment:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to record payment' },
      { status: 500 }
    )
  }
}
