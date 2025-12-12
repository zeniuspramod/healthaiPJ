import { NextRequest, NextResponse } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit, combineExternalMiddleware } from '@/lib/middleware/external-api-auth'
import { findManyTenantFiltered, findFirstTenantFiltered } from '@/lib/middleware/database-helpers'

/**
 * GET /api/external/patients/[id]/lab-results
 * 
 * Returns lab orders and results for a specific patient.
 * This endpoint is called by the Patient Portal to retrieve patient lab results.
 * 
 * Authentication: Requires valid API key from Patient Portal
 * Rate Limit: 500 requests per hour
 * 
 * Query Parameters:
 * - status (optional): Filter by lab order status (pending, completed, cancelled)
 * - from (optional): Start date filter (ISO string)
 * - to (optional): End date filter (ISO string)
 * - limit (optional): Maximum number of lab results to return (default: 50, max: 100)
 * - hasResults (optional): Filter by whether results are available (true/false)
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "labResults": [...],
 *     "total": 8,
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
      const hasResults = searchParams.get('hasResults')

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

      // Build where clause for lab orders
      const whereClause: any = {
        patientId,
      }

      if (status) {
        whereClause.status = status
      }

      if (hasResults === 'true') {
        whereClause.result = { not: null }
        whereClause.resultDate = { not: null }
      } else if (hasResults === 'false') {
        whereClause.OR = [
          { result: null },
          { resultDate: null }
        ]
      }

      if (from || to) {
        whereClause.orderDate = {}
        if (from) {
          whereClause.orderDate.gte = new Date(from)
        }
        if (to) {
          whereClause.orderDate.lte = new Date(to)
        }
      }

      // Get lab orders with tenant filtering
      const labOrders = await findManyTenantFiltered(patient.tenantId, 'labOrder', {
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
        orderBy: { orderDate: 'desc' },
        take: limit,
      })

      // Get total count for pagination
      const total = await findManyTenantFiltered(patient.tenantId, 'labOrder', {
        where: whereClause,
      }).then(results => results.length)

      // Format lab results for patient portal
      const formattedLabResults = labOrders.map(labOrder => ({
        id: labOrder.id,
        testCode: labOrder.testCode,
        testName: labOrder.testName,
        status: labOrder.status,
        priority: labOrder.priority,
        orderDate: labOrder.orderDate,
        collectionDate: labOrder.collectionDate,
        resultDate: labOrder.resultDate,
        result: labOrder.result,
        notes: labOrder.notes,
        createdAt: labOrder.createdAt,
        doctor: labOrder.doctor,
        // Derived fields for patient convenience
        hasResult: !!(labOrder.result && labOrder.resultDate),
        isCompleted: labOrder.status === 'completed',
        isPending: labOrder.status === 'pending',
      }))

      return NextResponse.json({
        success: true,
        data: {
          labResults: formattedLabResults,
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
      console.error('Error retrieving patient lab results:', error)
      
      return NextResponse.json({
        success: false,
        error: {
          code: 'LAB_RESULTS_ERROR',
          message: 'Failed to retrieve patient lab results',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        }
      }, { status: 500 })
    }
  })
)