/**
 * Enhanced Appointment Booking API
 * Books appointments with slot validation and payment
 */

import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { bookingService, paymentService } from '@healthai/services'
import { z } from 'zod'

// Validation schema
const bookAppointmentSchema = z.object({
  patientId: z.string(),
  doctorId: z.string(),
  slotId: z.string(),
  type: z.enum(['consultation', 'follow-up', 'telehealth', 'emergency', 'procedure']),
  reasonForVisit: z.string().min(1),
  notes: z.string().optional(),
  paymentRequired: z.boolean().optional(),
  payment: z.object({
    method: z.enum(['cash', 'card', 'upi', 'insurance', 'online']),
    paidAmount: z.number().min(0),
    transactionId: z.string().optional(),
    notes: z.string().optional(),
  }).optional(),
})

/**
 * POST /api/appointments/book
 * Book appointment with slot and payment
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const validated = bookAppointmentSchema.parse(body)

    const tenantId = (session.user as any).tenantId
    const userId = (session.user as any).id

    // Book appointment
    const { appointment, slot } = await bookingService.bookAppointment({
      tenantId,
      ...validated,
    })

    // Process payment if provided
    let paymentRecord = null
    if (validated.payment) {
      // Calculate fees
      const fees = await paymentService.calculateFees(validated.doctorId, validated.type)

      // Record payment
      paymentRecord = await paymentService.recordPayment(
        tenantId,
        appointment.id,
        {
          amount: fees.total,
          paidAmount: validated.payment.paidAmount,
          paymentMethod: validated.payment.method,
          transactionId: validated.payment.transactionId,
          transactionDate: new Date(),
          consultationFee: fees.consultationFee,
          registrationFee: fees.registrationFee,
          additionalCharges: fees.additionalCharges,
          discount: fees.discount,
          notes: validated.payment.notes,
          createdBy: userId,
        }
      )
    }

    return NextResponse.json({
      success: true,
      appointment,
      slot,
      payment: paymentRecord,
      receiptNumber: paymentRecord?.receiptNumber,
      message: 'Appointment booked successfully',
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.issues },
        { status: 400 }
      )
    }

    console.error('Error booking appointment:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to book appointment' },
      { status: 500 }
    )
  }
}
