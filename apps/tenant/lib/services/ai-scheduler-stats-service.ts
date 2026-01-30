import { getDbClient } from "@/lib/db-client"

/**
 * AI Scheduler Statistics Service
 * 
 * Provides statistics and metrics for AI-scheduled appointments
 * to monitor the effectiveness of the automated scheduling system.
 */

export interface AISchedulerStats {
  autoScheduledToday: number
  conflictsResolvedToday: number
  optimizationRate: number // percentage
  avgBookingTime: number // minutes
}

export interface AppointmentMetadata {
  aiScheduled?: boolean
  suggestionGeneratedAt?: string // ISO 8601
  confirmedAt?: string // ISO 8601
  conflictResolved?: boolean
  bookingDuration?: number // milliseconds
}

/**
 * AI Scheduler Statistics Service
 * 
 * Calculates real-time statistics for AI-scheduled appointments
 */
export class AISchedulerStatsService {
  /**
   * Get AI scheduler statistics for a specific tenant and date
   * 
   * @param tenantId - Tenant ID
   * @param date - Date to calculate statistics for (defaults to today)
   * @returns AI scheduler statistics
   */
  async getStats(tenantId: string, date?: Date): Promise<AISchedulerStats> {
    const targetDate = date || new Date()
    
    // Calculate start and end of the target date (00:00:00 to 23:59:59)
    const startDate = new Date(targetDate)
    startDate.setHours(0, 0, 0, 0)
    
    const endDate = new Date(targetDate)
    endDate.setHours(23, 59, 59, 999)

    // Fetch all AI-scheduled appointments for the target date
    const aiScheduledAppointments = await this.getAIScheduledAppointments(
      tenantId,
      startDate,
      endDate
    )

    // Calculate individual metrics
    const autoScheduledToday = aiScheduledAppointments.length
    const conflictsResolvedToday = this.calculateConflictsResolved(aiScheduledAppointments)
    const optimizationRate = this.calculateOptimizationRate(aiScheduledAppointments)
    const avgBookingTime = this.calculateAvgBookingTime(aiScheduledAppointments)

    return {
      autoScheduledToday,
      conflictsResolvedToday,
      optimizationRate,
      avgBookingTime,
    }
  }

  /**
   * Fetch all AI-scheduled appointments for a date range
   * 
   * @param tenantId - Tenant ID
   * @param startDate - Start of date range
   * @param endDate - End of date range
   * @returns Array of appointments with AI scheduler metadata
   */
  private async getAIScheduledAppointments(
    tenantId: string,
    startDate: Date,
    endDate: Date
  ) {
     const prisma = await getDbClient()
    const appointments = await prisma.appointment.findMany({
      where: {
        tenantId,
        appointmentDate: {
          gte: startDate,
          lte: endDate,
        },
        metadata: {
          path: ['aiScheduled'],
          equals: true,
        },
      },
      select: {
        id: true,
        status: true,
        metadata: true,
      },
    })

    return appointments
  }

  /**
   * Calculate the number of conflicts resolved by AI scheduler
   * 
   * @param appointments - Array of AI-scheduled appointments
   * @returns Count of conflicts resolved
   */
  private calculateConflictsResolved(
    appointments: Array<{ metadata: any }>
  ): number {
    return appointments.filter((appointment) => {
      const metadata = appointment.metadata as AppointmentMetadata
      return metadata?.conflictResolved === true
    }).length
  }

  /**
   * Calculate the optimization rate
   * 
   * Optimization rate = (successful bookings / total attempts) × 100
   * Successful bookings are appointments that are not cancelled
   * 
   * @param appointments - Array of AI-scheduled appointments
   * @returns Optimization rate as a percentage (0-100)
   */
  private calculateOptimizationRate(
    appointments: Array<{ status: string }>
  ): number {
    if (appointments.length === 0) {
      return 0
    }

    const successfulBookings = appointments.filter(
      (appointment) => appointment.status !== 'cancelled'
    ).length

    return Math.round((successfulBookings / appointments.length) * 100 * 10) / 10
  }

  /**
   * Calculate the average booking time
   * 
   * Average booking time is the mean time from opening the AI scheduler dialog
   * to confirming the appointment, measured in minutes
   * 
   * @param appointments - Array of AI-scheduled appointments
   * @returns Average booking time in minutes
   */
  private calculateAvgBookingTime(
    appointments: Array<{ metadata: any }>
  ): number {
    const appointmentsWithDuration = appointments.filter((appointment) => {
      const metadata = appointment.metadata as AppointmentMetadata
      return metadata?.bookingDuration && metadata.bookingDuration > 0
    })

    if (appointmentsWithDuration.length === 0) {
      return 0
    }

    const totalDuration = appointmentsWithDuration.reduce((sum, appointment) => {
      const metadata = appointment.metadata as AppointmentMetadata
      return sum + (metadata.bookingDuration || 0)
    }, 0)

    // Convert from milliseconds to minutes and round to 1 decimal place
    const avgDurationMs = totalDuration / appointmentsWithDuration.length
    const avgDurationMinutes = avgDurationMs / 60000

    return Math.round(avgDurationMinutes * 10) / 10
  }
}
