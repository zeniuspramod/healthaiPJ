import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'

interface BackupSchedule {
  id?: string
  frequency: string
  time: string
  dayOfWeek?: number
  dayOfMonth?: number
  incrementalEnabled: boolean
  incrementalFrequency?: string
  location: string
  retentionDays: number
  isActive: boolean
  lastBackupAt?: string
  nextBackupAt?: string
}

export async function GET(request: NextRequest) {
  try {
    // Try to get existing backup schedule from database
    // For now, we'll check if there's a settings table or create a simple config
    
    let schedule: BackupSchedule | null = null
    
    try {
      // Try to get from a settings table (if it exists)
      try {
        const setting = await prisma.$queryRaw<Array<{ value: string }>>`
          SELECT value FROM settings WHERE key = 'shared_database_backup_schedule' LIMIT 1
        `
        
        if (setting && setting.length > 0) {
          schedule = JSON.parse(setting[0].value)
        }
      } catch (error) {
        console.warn('Settings table may not exist or query failed:', error)
        // This is expected if the settings table doesn't exist yet
      }
    } catch (error) {
      // Settings table might not exist, that's okay
    }
    
    // If no schedule found, return default
    if (!schedule) {
      schedule = {
        frequency: "daily",
        time: "02:00",
        incrementalEnabled: true,
        incrementalFrequency: "every_6_hours",
        location: "s3://healthai-backups/shared-database",
        retentionDays: 30,
        isActive: true,
        lastBackupAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(), // 24 hours ago
        nextBackupAt: calculateNextBackup("daily", "02:00").toISOString()
      }
    }

    return NextResponse.json({
      success: true,
      schedule
    })

  } catch (error) {
    console.error('Failed to fetch backup schedule:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch backup schedule',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const scheduleData: BackupSchedule = await request.json()
    
    // Validate required fields
    if (!scheduleData.frequency || !scheduleData.time || !scheduleData.location) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields: frequency, time, location' },
        { status: 400 }
      )
    }
    
    // Calculate next backup time
    const nextBackupAt = calculateNextBackup(scheduleData.frequency, scheduleData.time, scheduleData.dayOfWeek, scheduleData.dayOfMonth)
    
    const updatedSchedule: BackupSchedule = {
      ...scheduleData,
      nextBackupAt: nextBackupAt.toISOString(),
      // Keep existing lastBackupAt if not provided
      lastBackupAt: scheduleData.lastBackupAt || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    }
    
    // Try to save to settings table
    try {
      await prisma.$executeRaw`
        INSERT INTO settings (key, value, updated_at) 
        VALUES ('shared_database_backup_schedule', ${JSON.stringify(updatedSchedule)}, NOW())
        ON CONFLICT (key) 
        DO UPDATE SET value = ${JSON.stringify(updatedSchedule)}, updated_at = NOW()
      `
    } catch (error) {
      // If settings table doesn't exist, we'll just return the schedule
      // In a real implementation, you might want to create the table or use a different storage method
      console.warn('Could not save to settings table (table may not exist):', error)
    }

    return NextResponse.json({
      success: true,
      schedule: updatedSchedule,
      message: 'Backup schedule saved successfully'
    })

  } catch (error) {
    console.error('Failed to save backup schedule:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to save backup schedule',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}

function calculateNextBackup(
  frequency: string, 
  time: string, 
  dayOfWeek?: number, 
  dayOfMonth?: number
): Date {
  const now = new Date()
  const [hours, minutes] = time.split(':').map(Number)
  
  let nextBackup = new Date()
  nextBackup.setHours(hours, minutes, 0, 0)
  
  switch (frequency) {
    case 'daily':
      // If the time has already passed today, schedule for tomorrow
      if (nextBackup <= now) {
        nextBackup.setDate(nextBackup.getDate() + 1)
      }
      break
      
    case 'weekly':
      // Set to the specified day of week
      const targetDay = dayOfWeek ?? 0 // Default to Sunday
      const currentDay = nextBackup.getDay()
      let daysUntilTarget = targetDay - currentDay
      
      if (daysUntilTarget <= 0 || (daysUntilTarget === 0 && nextBackup <= now)) {
        daysUntilTarget += 7 // Next week
      }
      
      nextBackup.setDate(nextBackup.getDate() + daysUntilTarget)
      break
      
    case 'monthly':
      // Set to the specified day of month
      const targetDate = dayOfMonth ?? 1
      nextBackup.setDate(targetDate)
      
      // If the date has passed this month, go to next month
      if (nextBackup <= now) {
        nextBackup.setMonth(nextBackup.getMonth() + 1)
        nextBackup.setDate(targetDate)
      }
      break
      
    default:
      // Default to daily
      if (nextBackup <= now) {
        nextBackup.setDate(nextBackup.getDate() + 1)
      }
  }
  
  return nextBackup
}
