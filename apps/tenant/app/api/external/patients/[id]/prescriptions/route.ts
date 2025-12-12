import { NextRequest, NextResponse } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit, combineExternalMiddleware } from '@/lib/middleware/external-api-auth'
import { findManyTenantFiltered, findFirstTenantFiltered } from '@/lib/middleware/database-helpers'

/**
 * GET /api/external/patients/[id]/prescriptions
 * 
 * Returns prescription orders for a specific patient.
 * This endpoint is called by the Patient Portal to retrieve patient prescriptions.
 * 
 * Authentication: Requires valid API key from Patient Portal
 * Rate Limit: 500 requests per hour
 * 
 * Query Parameters:
 * - status (optional): Filter by prescription status (active, completed, cancelled)
 * - from (optional): Start date filter (ISO string)
 * - to (optional): End date filter (ISO string)
 * - limit (optional): Maximum number of prescriptions to return (default: 50, max: 100)
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "prescriptions": [...],
 *     "total": 12,
 *     "patient": { "id": "...", "firstName": "...", "lastName": "..." }
 *   }
 * }
 */
export const GET = protectExternalApiRoute(
  combineExternalMiddleware(
    requireCaller(['patient-portal']),
    rateLimit(500) // 500 requests per hour for patient portal
  )(async (request: NextRequest, { authenticatedCaller }) => {
    try {
      const url = new URL(request.url)
      const patientId = url.pathname.split('/')[4] // Extract patient ID from path
      const { searchParams } = url

      // Parse query parameters
      const status = searchParams.get('status')
      const from = searchParams.get('from')
      const to = searchParams.get('to')
      const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)

      if (!patientId) {
        return NextResponse.json({
          success: false,
          error: {
            code: 'INVALID_PATIENT_ID',
            message: 'Patient ID is required',
          }
        }, { status: 400 })
      }

      // First, verify the patient exists and get tenant context
      // For external APIs, we need to determine tenantId from the patient record
      // We'll use a direct database connection for this lookup
      const { PrismaClient } = await import('@prisma/client')
      const db = new PrismaClient()
      
      const patient = await db.patient.findUnique({
        where: { id: patientId },
        select: {
          id: true,
          tenantId: true,
          firstName: true,
          lastName: true,
          mrn: true,
        },
      })
      
      // Clean up the temporary connection
      await db.$disconnect()

      if (!patient) {
        return NextResponse.json({
          success: false,
          error: {
            code: 'PATIENT_NOT_FOUND',
            message: 'Patient not found',
          }
        }, { status: 404 })
      }

      // Build where clause for prescription orders
      const whereClause: any = {
        patientId,
      }

      if (status) {
        whereClause.status = status
      }

      if (from || to) {
        whereClause.prescribedDate = {}
        if (from) {
          whereClause.prescribedDate.gte = new Date(from)
        }
        if (to) {
          whereClause.prescribedDate.lte = new Date(to)
        }
      }

      // Get prescription orders with tenant filtering
      const prescriptions = await findManyTenantFiltered(patient.tenantId, 'prescriptionOrder', {
        where: whereClause,
        include: {
          doctor: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              role: true,
            },
          },
        },
        orderBy: { prescribedDate: 'desc' },
        take: limit,
      })

      // Get total count for pagination
      const total = await findManyTenantFiltered(patient.tenantId, 'prescriptionOrder', {
        where: whereClause,
      }).then(results => results.length)

      // Format prescriptions for patient portal
      const formattedPrescriptions = prescriptions.map(prescription => ({
        id: prescription.id,
        medicationCode: prescription.medicationCode,
        medicationName: prescription.medicationName,
        dosage: prescription.dosage,
        frequency: prescription.frequency,
        duration: prescription.duration,
        quantity: prescription.quantity,
        refills: prescription.refills,
        instructions: prescription.instructions,
        status: prescription.status,
        prescribedDate: prescription.prescribedDate,
        dispensedDate: prescription.dispensedDate,
        createdAt: prescription.createdAt,
        doctor: prescription.doctor,
      }))

      return NextResponse.json({
        success: true,
        data: {
          prescriptions: formattedPrescriptions,
          total,
          patient: {
            id: patient.id,
            firstName: patient.firstName,
            lastName: patient.lastName,
            mrn: patient.mrn,
          },
        },
      })

    } catch (error) {
      console.error('Error retrieving patient prescriptions:', error)
      
      return NextResponse.json({
        success: false,
        error: {
          code: 'PRESCRIPTIONS_ERROR',
          message: 'Failed to retrieve patient prescriptions',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        }
      }, { status: 500 })
    }
  })
)