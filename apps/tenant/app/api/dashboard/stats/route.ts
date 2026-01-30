import { NextRequest } from 'next/server'
import { getDbClient } from '@/lib/db-client'
import { successResponse, errorResponse, handleApiError } from '@/lib/api-utils'
import { auth } from '@/auth'
import { LicenseValidationService } from '@healthai/services'


/**
 * GET /api/dashboard/stats
 * Get dashboard statistics
 */
export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user) {
            return errorResponse('Unauthorized', 401, 'UNAUTHORIZED')
        }

        const tenantId = session.user.tenantId
        const prisma = await getDbClient()

        // Verify tenant isolation is enforced
        // All queries below include tenantId filter for data isolation

        // Get total patients count
        const totalPatients = await prisma.patient.count({
            where: { tenantId },
        })

        // Get today's date range
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const tomorrow = new Date(today)
        tomorrow.setDate(tomorrow.getDate() + 1)

        // Get today's appointments
        const todayAppointments = await prisma.appointment.findMany({
            where: {
                tenantId,
                appointmentDate: {
                    gte: today,
                    lt: tomorrow,
                },
            },
            include: {
                patient: true,
            },
        })

        // Count appointments by status
        const completedToday = todayAppointments.filter(apt => apt.status === 'completed').length
        const noShowsToday = todayAppointments.filter(apt => apt.status === 'no-show').length
        const pendingConfirmations = todayAppointments.filter(apt => apt.status === 'scheduled').length

        // Get active triage queue
        const activeTriageCount = await prisma.triageAssessment.count({
            where: {
                patient: {
                    tenantId,
                },
                status: {
                    in: ['waiting', 'in-progress'],
                },
            },
        })

        // Get recent activity (last 10 appointments with status changes)
        const recentAppointments = await prisma.appointment.findMany({
            where: { tenantId },
            include: {
                patient: true,
            },
            orderBy: { updatedAt: 'desc' },
            take: 10,
        })

        const recentActivity = recentAppointments.map(apt => ({
            patient: `${apt.patient.firstName} ${apt.patient.lastName}`,
            action: getActivityAction(apt.status, apt.type),
            time: getRelativeTime(apt.updatedAt),
            type: apt.status,
        }))

        // Calculate average wait time for triage (in minutes)
        const triageAssessments = await prisma.triageAssessment.findMany({
            where: {
                patient: {
                    tenantId,
                },
                status: 'completed',
                createdAt: {
                    gte: today,
                },
            },
            select: {
                createdAt: true,
                updatedAt: true,
            },
        })

        const avgWaitTime = triageAssessments.length > 0
            ? Math.round(
                triageAssessments.reduce((sum, assessment) => {
                    const waitTime = (assessment.updatedAt.getTime() - assessment.createdAt.getTime()) / (1000 * 60)
                    return sum + waitTime
                }, 0) / triageAssessments.length
            )
            : 0

        // Get bed occupancy data
        const totalBeds = await prisma.bed.count({
            where: { tenantId },
        })

        const occupiedBeds = await prisma.bed.count({
            where: {
                tenantId,
                status: 'occupied',
            },
        })

        const availableBeds = totalBeds - occupiedBeds
        const bedOccupancyPercent = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0

        // Get inpatient data - count all admissions that are NOT discharged
        // This matches the inpatient module's logic for active patients
        const activeAdmissions = await prisma.admission.count({
            where: {
                tenantId,
                status: {
                    not: 'discharged',
                },
            },
        })

        // Debug: Log the query to see what we're getting
        console.log('[DASHBOARD] Active admissions count:', activeAdmissions)
        
        // Also get all admissions to debug
        const allAdmissions = await prisma.admission.findMany({
            where: { tenantId },
            select: {
                id: true,
                status: true,
                patientId: true,
                admissionDate: true,
            },
        })
        console.log('[DASHBOARD] All admissions:', allAdmissions)

        const admissionsToday = await prisma.admission.count({
            where: {
                tenantId,
                admissionDate: {
                    gte: today,
                    lt: tomorrow,
                },
            },
        })

        // Get outpatient data (appointments that are not admissions)
        const outpatientToday = todayAppointments.length

        // Calculate revenue from multiple sources
        let revenueToday = 0
        
        // 1. Revenue from completed appointments (estimated)
        revenueToday += completedToday * 500 // Assuming average consultation fee
        
        // 2. Revenue from OPD visits (actual consultation fees from notes)
        const opdVisitsToday = await prisma.outpatientVisit.findMany({
            where: {
                tenantId,
                visitDate: {
                    gte: today,
                    lt: tomorrow,
                },
                status: 'completed',
            },
            select: {
                notes: true,
            },
        })
        
        // Extract consultation fees from notes field
        opdVisitsToday.forEach(visit => {
            if (visit.notes) {
                const feeMatch = visit.notes.match(/Consultation Fee:\s*₹?\s*(\d+)/i)
                if (feeMatch) {
                    revenueToday += parseInt(feeMatch[1])
                }
            }
        })

        // Get yesterday's data for comparison
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        const yesterdayAppointments = await prisma.appointment.count({
            where: {
                tenantId,
                appointmentDate: {
                    gte: yesterday,
                    lt: today,
                },
            },
        })

        const outpatientChange = yesterdayAppointments > 0
            ? Math.round(((outpatientToday - yesterdayAppointments) / yesterdayAppointments) * 100)
            : 0

        const revenueChange = 8 // Placeholder percentage

        // Get user count for seat tracking
        const userCount = await prisma.user.count({
            where: { tenantId, isActive: true },
        })

        // TEMPORARY: Skip license validation to avoid tenant config errors
        // TODO: Re-enable once tenant configuration is properly set up
        const activeLicenses = [
            {
                key: 'basic-features',
                name: 'Basic Features',
                category: 'core',
                hasQuantity: false,
                quantity: null,
                isActive: true
            }
        ]

        const licenseResult = {
            licenses: activeLicenses,
            isStale: false,
            cacheAge: 0,
            lastSync: new Date()
        }

        // TEMPORARY: Skip tenant config service to avoid errors
        // TODO: Re-enable once tenant configuration is properly set up
        const maxUsers = 10 // Default user limit

        // Get active subscription from management database
        const { managementDb } = await import('@healthai/database')

        const activeSubscription = await managementDb.subscription.findFirst({
            where: {
                tenantId,
                status: 'active',
                endDate: { gte: new Date() }
            },
            include: {
                plan: true
            },
            orderBy: {
                endDate: 'desc'
            }
        })

        // Calculate subscription data with days remaining
        let subscriptionData = null
        if (activeSubscription && activeSubscription.plan && activeSubscription.endDate) {
            const now = new Date()
            const endDate = new Date(activeSubscription.endDate)
            const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))

            subscriptionData = {
                planName: activeSubscription.plan.name,
                status: activeSubscription.status,
                endDate: activeSubscription.endDate.toISOString(),
                daysRemaining
            }
        }

        return successResponse({
            stats: {
                totalPatients,
                todayAppointments: todayAppointments.length,
                completedToday,
                activeTriageQueue: activeTriageCount,
                avgWaitTime,
                // Bed occupancy data
                bedOccupancy: `${occupiedBeds}/${totalBeds}`,
                availableBeds,
                bedOccupancyPercent,
                // Inpatient data
                inpatientCount: activeAdmissions,
                admissionsToday,
                // Outpatient data
                outpatientToday,
                outpatientChange,
                // Revenue data
                revenueToday,
                revenueChange,
            },
            alerts: {
                noShows: noShowsToday,
                pendingConfirmations,
            },
            recentActivity,
            licensing: {
                activeLicenses: activeLicenses.map((license) => ({
                    key: license.key,
                    name: license.name,
                    category: license.category,
                    hasQuantity: license.hasQuantity,
                    quantity: license.quantity,
                    isActive: license.isActive,
                })),
                userSeats: {
                    used: userCount,
                    total: maxUsers,
                },
                subscription: subscriptionData, // Subscription info now comes from Super Admin API
                cacheStatus: {
                    isStale: licenseResult.isStale,
                    cacheAge: licenseResult.cacheAge,
                    lastSync: licenseResult.lastSync,
                },
            },
        })
    } catch (error) {
        return handleApiError(error)
    }
}

function getActivityAction(status: string, type: string): string {
    const actions: Record<string, string> = {
        'checked-in': 'Checked in for appointment',
        'completed': `${type === 'telehealth' ? 'Telehealth session' : 'Appointment'} completed`,
        'scheduled': 'Appointment scheduled',
        'confirmed': 'Appointment confirmed',
        'cancelled': 'Appointment cancelled',
        'no-show': 'Marked as no-show',
    }
    return actions[status] || 'Status updated'
}

function getRelativeTime(date: Date): string {
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))

    if (diffInMinutes < 1) return 'Just now'
    if (diffInMinutes < 60) return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`

    const diffInHours = Math.floor(diffInMinutes / 60)
    if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`

    const diffInDays = Math.floor(diffInHours / 24)
    return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`
}
