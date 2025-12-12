import { NextRequest, NextResponse } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit, combineExternalMiddleware } from '@/lib/middleware/external-api-auth'
import { findManyTenantFiltered, findFirstTenantFiltered } from '@/lib/middleware/database-helpers'

/**
 * GET /api/external/patients/[id]/records
 * 
 * Returns medical records for a specific patient.
 * This endpoint is called by the Patient Portal to retrieve patient medical records.
 * 
 * Authentication: Requires valid API key from Patient Portal
 * Rate Limit: 500 requests per hour
 * 
 * Query Parameters:
 * - from (optional): Start date filter (ISO string)
 * - to (optional): End date filter (ISO string)
 * - limit (optional): Maximum number of records to return (default: 50, max: 100)
 * - type (optional): Filter by record type (visit, consultation, emergency)
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "medicalRecords": [...],
 *     "total": 15,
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
      const from = searchParams.get('from')
      const to = searchParams.get('to')
      const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100)
      const type = searchParams.get('type')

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

      // Build where clause for medical records
      const whereClause: any = {
        patientId,
      }

      if (from || to) {
        whereClause.visitDate = {}
        if (from) {
          whereClause.visitDate.gte = new Date(from)
        }
        if (to) {
          whereClause.visitDate.lte = new Date(to)
        }
      }

      // Get medical records with tenant filtering
      const medicalRecords = await findManyTenantFiltered(patient.tenantId, 'medicalRecord', {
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
        orderBy: { visitDate: 'desc' },
        take: limit,
      })

      // Get total count for pagination
      const total = await findManyTenantFiltered(patient.tenantId, 'medicalRecord', {
        where: whereClause,
      }).then(results => results.length)

      // Sanitize sensitive information for patient portal
      const sanitizedRecords = medicalRecords.map(record => ({
        id: record.id,
        visitDate: record.visitDate,
        chiefComplaint: record.chiefComplaint,
        symptoms: record.symptoms,
        diagnosis: record.diagnosis,
        prescription: record.prescription,
        notes: record.notes,
        createdAt: record.createdAt,
        doctor: record.doctor,
      }))

      return NextResponse.json({
        success: true,
        data: {
          medicalRecords: sanitizedRecords,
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
      console.error('Error retrieving patient medical records:', error)
      
      return NextResponse.json({
        success: false,
        error: {
          code: 'RECORDS_ERROR',
          message: 'Failed to retrieve patient medical records',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        }
      }, { status: 500 })
    }
  })
)