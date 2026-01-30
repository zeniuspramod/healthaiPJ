/**
 * Payment Refund API
 * Processes refunds for appointment payments
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { paymentService } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const refundSchema = z.object({
  paymentId: z.string(),
  amount: z.number().min(0),
  reason: z.string().min(1),
})

/**
 * POST /api/appointments/[id]/payment/refund
 * Process refund for payment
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

    // Check if user is admin or authorized staff
    const userRole = (session.user as any).role
    if (!['admin', 'receptionist'].includes(userRole)) {
      return NextResponse.json(
        { error: 'Forbidden: Only admins or receptionists can process refunds' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const validated = refundSchema.parse(body)

    const payment = await paymentService.processRefund(
      validated.paymentId,
      {
        amount: validated.amount,
        reason: validated.reason,
      }
    )

    return NextResponse.json({
      success: true,
      payment,
      message: 'Refund processed successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error processing refund:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to process refund' },
      { status: 500 }
    )
  }
}
