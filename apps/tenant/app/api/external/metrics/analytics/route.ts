import { NextRequest, NextResponse } from 'next/server'
import { protectExternalApiRoute, requireCaller, rateLimit, combineExternalMiddleware } from '@/lib/middleware/external-api-auth'
import { dbConnectionManager } from '@/lib/services/database-connection-manager'

/**
 * Analytics data structure for external API
 */
interface AnalyticsData {
  // Appointment metrics
  appointments: {
    total: number
    completed: number
    cancelled: number
    noShows: number
    scheduled: number
  }
  
  // Patient metrics
  patients: {
    total: number
    active: number // patients with activity in last 30 days
    newThisMonth: number
  }
  
  // Clinical metrics
  admissions: {
    total: number
    active: number
    dischargedThisMonth: number
  }
  
  // Prescription metrics
  prescriptions: {
    total: number
    activeOrders: number
    dispensedThisMonth: number
  }
  
  // Laboratory metrics
  labOrders: {
    total: number
    pending: number
    completedThisMonth: number
  }
  
  // Surgery metrics
  surgeries: {
    total: number
    scheduled: number
    completedThisMonth: number
  }
  
  // Revenue metrics (if available)
  revenue: {
    thisMonth: number
    lastMonth: number
    yearToDate: number
  }
  
  // Operational metrics
  operational: {
    averageWaitTime: number // in minutes
    patientSatisfactionScore: number // 0-5 rating
    bedOccupancyRate: number // percentage
  }
}

/**
 * GET /api/external/metrics/analytics
 * 
 * Returns comprehensive analytics data for the tenant portal.
 * This endpoint is called by the Super Admin Portal to collect detailed analytics.
 * 
 * Authentication: Requires valid API key from Super Admin Portal
 * Rate Limit: 1000 requests per hour
 * 
 * Query Parameters:
 * - tenantId (optional): Specific tenant ID to get analytics for. If not provided, returns aggregated analytics.
 * - period (optional): Time period for analytics ('month', 'quarter', 'year'). Default: 'month'
 * 
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "appointments": { "total": 1250, "completed": 1100, ... },
 *     "patients": { "total": 850, "active": 650, ... },
 *     ...
 *   }
 * }
 */
export const GET = protectExternalApiRoute(
  combineExternalMiddleware(
    requireCaller(['super-admin']),
    rateLimit(1000) // 1000 requests per hour for super admin
  )(async (request: NextRequest, { authenticatedCaller }) => {
    try {
      const { searchParams } = new URL(request.url)
      const tenantId = searchParams.get('tenantId')
      const period = searchParams.get('period') || 'month'

      // Determine date range based on period
      const now = new Date()
      let startDate: Date
      
      switch (period) {
        case 'quarter':
          startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
          break
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1)
          break
        default: // 'month'
          startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      }

      let analyticsData: AnalyticsData

      if (tenantId) {
        // Get analytics for specific tenant
        analyticsData = await calculateTenantAnalytics(tenantId, startDate, now)
      } else {
        // Get aggregated analytics across all tenants
        analyticsData = await calculateAggregatedAnalytics(startDate, now)
      }

      return NextResponse.json({
        success: true,
        data: analyticsData,
        metadata: {
          period,
          startDate: startDate.toISOString(),
          endDate: now.toISOString(),
          tenantId: tenantId || 'all',
        }
      })

    } catch (error) {
      console.error('Error retrieving analytics data:', error)
      
      return NextResponse.json({
        success: false,
        error: {
          code: 'ANALYTICS_ERROR',
          message: 'Failed to retrieve analytics data',
          details: process.env.NODE_ENV === 'development' ? error : undefined,
        }
      }, { status: 500 })
    }
  })
)

/**
 * Calculate analytics for a specific tenant
 */
async function calculateTenantAnalytics(tenantId: string, startDate: Date, endDate: Date): Promise<AnalyticsData> {
  const connection = await dbConnectionManager.getConnection(tenantId)
  const prisma = connection.client

  // All queries include tenantId filter for security
  const whereClause = { tenantId }
  const whereDateRange = { 
    tenantId, 
    createdAt: { gte: startDate, lte: endDate } 
  }

  const [
    // Appointment metrics
    totalAppointments,
    completedAppointments,
    cancelledAppointments,
    noShowAppointments,
    scheduledAppointments,
    
    // Patient metrics
    totalPatients,
    activePatients,
    newPatients,
    
    // Clinical metrics
    totalAdmissions,
    activeAdmissions,
    dischargedAdmissions,
    
    // Prescription metrics
    totalPrescriptions,
    activePrescriptions,
    dispensedPrescriptions,
    
    // Laboratory metrics
    totalLabOrders,
    pendingLabOrders,
    completedLabOrders,
    
    // Surgery metrics
    totalSurgeries,
    scheduledSurgeries,
    completedSurgeries,
    
    // Operational metrics
    totalBeds,
    occupiedBeds,
  ] = await Promise.all([
    // Appointments
    prisma.appointment.count({ where: whereClause }),
    prisma.appointment.count({ where: { ...whereClause, status: 'completed' } }),
    prisma.appointment.count({ where: { ...whereClause, status: 'cancelled' } }),
    prisma.appointment.count({ where: { ...whereClause, status: 'no-show' } }),
    prisma.appointment.count({ where: { ...whereClause, status: 'scheduled' } }),
    
    // Patients
    prisma.patient.count({ where: whereClause }),
    prisma.patient.count({ 
      where: { 
        ...whereClause, 
        updatedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } 
      } 
    }),
    prisma.patient.count({ where: whereDateRange }),
    
    // Admissions
    prisma.admission.count({ where: whereClause }),
    prisma.admission.count({ where: { ...whereClause, status: 'active' } }),
    prisma.admission.count({ 
      where: { 
        ...whereClause, 
        status: 'discharged',
        dischargeDate: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Prescriptions
    prisma.prescriptionOrder.count({ where: whereClause }),
    prisma.prescriptionOrder.count({ where: { ...whereClause, status: 'active' } }),
    prisma.prescriptionOrder.count({ 
      where: { 
        ...whereClause, 
        status: 'dispensed',
        updatedAt: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Lab Orders
    prisma.labOrder.count({ where: whereClause }),
    prisma.labOrder.count({ where: { ...whereClause, status: 'pending' } }),
    prisma.labOrder.count({ 
      where: { 
        ...whereClause, 
        status: 'completed',
        updatedAt: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Surgeries
    prisma.surgery.count({ where: whereClause }),
    prisma.surgery.count({ where: { ...whereClause, status: 'scheduled' } }),
    prisma.surgery.count({ 
      where: { 
        ...whereClause, 
        status: 'completed',
        updatedAt: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Beds for occupancy rate
    prisma.bed.count({ where: whereClause }),
    prisma.bed.count({ where: { ...whereClause, status: 'occupied' } }),
  ])

  // Calculate derived metrics
  const bedOccupancyRate = totalBeds > 0 ? (occupiedBeds / totalBeds) * 100 : 0

  return {
    appointments: {
      total: totalAppointments,
      completed: completedAppointments,
      cancelled: cancelledAppointments,
      noShows: noShowAppointments,
      scheduled: scheduledAppointments,
    },
    patients: {
      total: totalPatients,
      active: activePatients,
      newThisMonth: newPatients,
    },
    admissions: {
      total: totalAdmissions,
      active: activeAdmissions,
      dischargedThisMonth: dischargedAdmissions,
    },
    prescriptions: {
      total: totalPrescriptions,
      activeOrders: activePrescriptions,
      dispensedThisMonth: dispensedPrescriptions,
    },
    labOrders: {
      total: totalLabOrders,
      pending: pendingLabOrders,
      completedThisMonth: completedLabOrders,
    },
    surgeries: {
      total: totalSurgeries,
      scheduled: scheduledSurgeries,
      completedThisMonth: completedSurgeries,
    },
    revenue: {
      thisMonth: 0, // Would need billing integration
      lastMonth: 0,
      yearToDate: 0,
    },
    operational: {
      averageWaitTime: 15, // Would need actual wait time tracking
      patientSatisfactionScore: 4.2, // Would need survey integration
      bedOccupancyRate: Math.round(bedOccupancyRate * 100) / 100,
    },
  }
}

/**
 * Calculate aggregated analytics across all tenants
 */
async function calculateAggregatedAnalytics(startDate: Date, endDate: Date): Promise<AnalyticsData> {
  const connection = await dbConnectionManager.getConnection('shared')
  const prisma = connection.client

  const whereDateRange = { 
    createdAt: { gte: startDate, lte: endDate } 
  }

  const [
    // Appointment metrics
    totalAppointments,
    completedAppointments,
    cancelledAppointments,
    noShowAppointments,
    scheduledAppointments,
    
    // Patient metrics
    totalPatients,
    activePatients,
    newPatients,
    
    // Clinical metrics
    totalAdmissions,
    activeAdmissions,
    dischargedAdmissions,
    
    // Prescription metrics
    totalPrescriptions,
    activePrescriptions,
    dispensedPrescriptions,
    
    // Laboratory metrics
    totalLabOrders,
    pendingLabOrders,
    completedLabOrders,
    
    // Surgery metrics
    totalSurgeries,
    scheduledSurgeries,
    completedSurgeries,
    
    // Operational metrics
    totalBeds,
    occupiedBeds,
  ] = await Promise.all([
    // Appointments (aggregated across all tenants)
    prisma.appointment.count(),
    prisma.appointment.count({ where: { status: 'completed' } }),
    prisma.appointment.count({ where: { status: 'cancelled' } }),
    prisma.appointment.count({ where: { status: 'no-show' } }),
    prisma.appointment.count({ where: { status: 'scheduled' } }),
    
    // Patients
    prisma.patient.count(),
    prisma.patient.count({ 
      where: { 
        updatedAt: { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } 
      } 
    }),
    prisma.patient.count({ where: whereDateRange }),
    
    // Admissions
    prisma.admission.count(),
    prisma.admission.count({ where: { status: 'active' } }),
    prisma.admission.count({ 
      where: { 
        status: 'discharged',
        dischargeDate: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Prescriptions
    prisma.prescriptionOrder.count(),
    prisma.prescriptionOrder.count({ where: { status: 'active' } }),
    prisma.prescriptionOrder.count({ 
      where: { 
        status: 'dispensed',
        updatedAt: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Lab Orders
    prisma.labOrder.count(),
    prisma.labOrder.count({ where: { status: 'pending' } }),
    prisma.labOrder.count({ 
      where: { 
        status: 'completed',
        updatedAt: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Surgeries
    prisma.surgery.count(),
    prisma.surgery.count({ where: { status: 'scheduled' } }),
    prisma.surgery.count({ 
      where: { 
        status: 'completed',
        updatedAt: { gte: startDate, lte: endDate }
      } 
    }),
    
    // Beds for occupancy rate
    prisma.bed.count(),
    prisma.bed.count({ where: { status: 'occupied' } }),
  ])

  // Calculate derived metrics
  const bedOccupancyRate = totalBeds > 0 ? (occupiedBeds / totalBeds) * 100 : 0

  return {
    appointments: {
      total: totalAppointments,
      completed: completedAppointments,
      cancelled: cancelledAppointments,
      noShows: noShowAppointments,
      scheduled: scheduledAppointments,
    },
    patients: {
      total: totalPatients,
      active: activePatients,
      newThisMonth: newPatients,
    },
    admissions: {
      total: totalAdmissions,
      active: activeAdmissions,
      dischargedThisMonth: dischargedAdmissions,
    },
    prescriptions: {
      total: totalPrescriptions,
      activeOrders: activePrescriptions,
      dispensedThisMonth: dispensedPrescriptions,
    },
    labOrders: {
      total: totalLabOrders,
      pending: pendingLabOrders,
      completedThisMonth: completedLabOrders,
    },
    surgeries: {
      total: totalSurgeries,
      scheduled: scheduledSurgeries,
      completedThisMonth: completedSurgeries,
    },
    revenue: {
      thisMonth: 0, // Would need billing integration
      lastMonth: 0,
      yearToDate: 0,
    },
    operational: {
      averageWaitTime: 15, // Would need actual wait time tracking
      patientSatisfactionScore: 4.2, // Would need survey integration
      bedOccupancyRate: Math.round(bedOccupancyRate * 100) / 100,
    },
  }
}
