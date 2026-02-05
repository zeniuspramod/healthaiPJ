/**
 * Attendance Export Service
 * Location: apps/hospital/services/attendance/attendance-export.service.ts
 * Requirements: 5.9 - Support attendance export for payroll integration
 * 
 * Generates CSV/Excel exports of attendance data for payroll systems.
 * Follows India-specific date format (DD/MM/YYYY) and IST timezone.
 */

import { getHospitalTenantContext } from '@healthai/database'
import { AttendanceRepository } from './attendance.repository'
import {
  type AttendanceExportQuery,
  validateAttendanceExportQuery,
  ATTENDANCE_STATUS_LABELS,
} from './attendance.contract'
import { invalidDateRangeError } from './attendance.errors'
import { AuditLogger, AuditResource } from '@/lib/security'

// ============================================================================
// CONSTANTS
// ============================================================================

const CSV_HEADERS = [
  'Employee ID',
  'Employee Name',
  'Department',
  'Date',
  'Check-In Time',
  'Check-Out Time',
  'Working Hours',
  'Overtime Hours',
  'Status',
  'Late',
  'Late By (mins)',
  'Early Departure',
  'Early By (mins)',
  'Approved',
  'Remarks',
] as const

const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Kolkata',
}

const TIME_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  hour: '2-digit',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
}

// ============================================================================
// TYPES
// ============================================================================

interface ExportRow {
  employeeId: string
  employeeName: string
  department: string
  date: string
  checkInTime: string
  checkOutTime: string
  workingHours: string
  overtimeHours: string
  status: string
  isLate: string
  lateByMinutes: string
  isEarlyDeparture: string
  earlyByMinutes: string
  approved: string
  remarks: string
}

interface ExportResult {
  data: string
  filename: string
  contentType: string
}

// ============================================================================
// SERVICE
// ============================================================================

export class AttendanceExportService {
  // ---------------------------------------------------------------------------
  // EXPORT
  // ---------------------------------------------------------------------------

  static async export(
    tenantId: string,
    userId: string,
    params: AttendanceExportQuery
  ): Promise<ExportResult> {
    const query = validateAttendanceExportQuery(params)

    if (query.fromDate > query.toDate) {
      throw invalidDateRangeError(query.fromDate, query.toDate)
    }

    // Fetch attendance data
    const rows = await this.fetchExportData(tenantId, query)

    // Generate export based on format
    const result = query.format === 'excel'
      ? this.generateExcelCsv(rows, query)
      : this.generateCsv(rows, query)

    // Audit log
    await AuditLogger.logConfigChange({
      tenantId,
      userId,
      resource: AuditResource.ATTENDANCE,
      newValues: {
        action: 'export',
        format: query.format,
        recordCount: rows.length,
        fromDate: query.fromDate.toISOString(),
        toDate: query.toDate.toISOString(),
      },
      description: `Attendance data exported (${rows.length} records)`,
    })

    return result
  }

  // ---------------------------------------------------------------------------
  // DATA FETCHING
  // ---------------------------------------------------------------------------

  private static async fetchExportData(
    tenantId: string,
    query: AttendanceExportQuery
  ): Promise<ExportRow[]> {
    const { db } = await getHospitalTenantContext(tenantId)

    const where: Record<string, unknown> = {
      tenantId,
      date: {
        gte: query.fromDate,
        lte: query.toDate,
      },
    }

    if (query.staffMemberId) {
      where.staffMemberId = query.staffMemberId
    }

    if (query.departmentId) {
      where.staffMember = {
        departmentId: query.departmentId,
      }
    }

    const records = await db.attendance.findMany({
      where,
      orderBy: [{ date: 'asc' }, { staffMemberId: 'asc' }],
      include: {
        staffMember: {
          select: {
            employeeId: true,
            firstName: true,
            lastName: true,
            department: {
              select: { name: true },
            },
          },
        },
      },
    })

    return records.map((record) => this.toExportRow(record))
  }

  // ---------------------------------------------------------------------------
  // CSV GENERATION
  // ---------------------------------------------------------------------------

  private static generateCsv(
    rows: ExportRow[],
    query: AttendanceExportQuery
  ): ExportResult {
    const lines: string[] = []

    // Header row
    lines.push(CSV_HEADERS.join(','))

    // Data rows
    for (const row of rows) {
      lines.push(this.rowToCsvLine(row))
    }

    const filename = this.generateFilename(query, 'csv')

    return {
      data: lines.join('\n'),
      filename,
      contentType: 'text/csv',
    }
  }

  private static generateExcelCsv(
    rows: ExportRow[],
    query: AttendanceExportQuery
  ): ExportResult {
    // Excel-compatible CSV with BOM for proper UTF-8 handling
    const BOM = '\uFEFF'
    const lines: string[] = []

    // Header row
    lines.push(CSV_HEADERS.join(','))

    // Data rows
    for (const row of rows) {
      lines.push(this.rowToCsvLine(row))
    }

    const filename = this.generateFilename(query, 'csv')

    return {
      data: BOM + lines.join('\r\n'),
      filename,
      contentType: 'application/vnd.ms-excel',
    }
  }

  // ---------------------------------------------------------------------------
  // HELPERS
  // ---------------------------------------------------------------------------

  private static toExportRow(record: {
    date: Date
    checkInTime: Date | null
    checkOutTime: Date | null
    workingHours: number | null
    overtimeHours: number | null
    status: string
    isLate: boolean
    lateByMinutes: number | null
    isEarlyDeparture: boolean
    earlyByMinutes: number | null
    approvedBy: string | null
    remarks: string | null
    staffMember: {
      employeeId: string
      firstName: string
      lastName: string
      department: { name: string } | null
    } | null
  }): ExportRow {
    const staff = record.staffMember

    return {
      employeeId: staff?.employeeId || '',
      employeeName: staff ? `${staff.firstName} ${staff.lastName}` : '',
      department: staff?.department?.name || '',
      date: this.formatDate(record.date),
      checkInTime: record.checkInTime ? this.formatTime(record.checkInTime) : '',
      checkOutTime: record.checkOutTime ? this.formatTime(record.checkOutTime) : '',
      workingHours: record.workingHours?.toFixed(2) || '',
      overtimeHours: record.overtimeHours?.toFixed(2) || '0.00',
      status: ATTENDANCE_STATUS_LABELS[record.status as keyof typeof ATTENDANCE_STATUS_LABELS] || record.status,
      isLate: record.isLate ? 'Yes' : 'No',
      lateByMinutes: record.lateByMinutes?.toString() || '',
      isEarlyDeparture: record.isEarlyDeparture ? 'Yes' : 'No',
      earlyByMinutes: record.earlyByMinutes?.toString() || '',
      approved: record.approvedBy ? 'Yes' : 'No',
      remarks: record.remarks || '',
    }
  }

  private static rowToCsvLine(row: ExportRow): string {
    return [
      this.escapeCsvField(row.employeeId),
      this.escapeCsvField(row.employeeName),
      this.escapeCsvField(row.department),
      this.escapeCsvField(row.date),
      this.escapeCsvField(row.checkInTime),
      this.escapeCsvField(row.checkOutTime),
      this.escapeCsvField(row.workingHours),
      this.escapeCsvField(row.overtimeHours),
      this.escapeCsvField(row.status),
      this.escapeCsvField(row.isLate),
      this.escapeCsvField(row.lateByMinutes),
      this.escapeCsvField(row.isEarlyDeparture),
      this.escapeCsvField(row.earlyByMinutes),
      this.escapeCsvField(row.approved),
      this.escapeCsvField(row.remarks),
    ].join(',')
  }

  private static escapeCsvField(value: string): string {
    if (!value) return ''
    // Escape quotes and wrap in quotes if contains comma, quote, or newline
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`
    }
    return value
  }

  private static formatDate(date: Date): string {
    return date.toLocaleDateString('en-IN', DATE_FORMAT_OPTIONS)
  }

  private static formatTime(date: Date): string {
    return date.toLocaleTimeString('en-IN', TIME_FORMAT_OPTIONS)
  }

  private static generateFilename(
    query: AttendanceExportQuery,
    extension: string
  ): string {
    const fromStr = query.fromDate.toISOString().split('T')[0]
    const toStr = query.toDate.toISOString().split('T')[0]
    return `attendance_${fromStr}_to_${toStr}.${extension}`
  }
}
