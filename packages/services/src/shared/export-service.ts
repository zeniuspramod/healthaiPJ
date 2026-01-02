import * as XLSX from 'xlsx'
import { saveAs } from 'file-saver'

/**
 * Export service for analytics data
 * Supports CSV, Excel, and JSON formats
 */
export class ExportService {
    /**
     * Export data to CSV
     */
    static toCSV(data: any[], filename: string, columns?: string[]) {
        if (!data || data.length === 0) {
            throw new Error('No data to export')
        }

        // Get headers
        const headers = columns || Object.keys(data[0])

        // Create CSV content
        const csvContent = [
            headers.join(','),
            ...data.map((row) =>
                headers.map((header) => {
                    const value = row[header]
                    // Handle values with commas or quotes
                    if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
                        return `"${value.replace(/"/g, '""')}"`
                    }
                    return value ?? ''
                }).join(',')
            ),
        ].join('\n')

        // Create blob and download
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
        saveAs(blob, `${filename}.csv`)
    }

    /**
     * Export data to Excel
     */
    static toExcel(data: any[], filename: string, sheetName: string = 'Data') {
        if (!data || data.length === 0) {
            throw new Error('No data to export')
        }

        // Create worksheet
        const ws = XLSX.utils.json_to_sheet(data)

        // Create workbook
        const wb = XLSX.utils.book_new()
        XLSX.utils.book_append_sheet(wb, ws, sheetName)

        // Generate Excel file
        XLSX.writeFile(wb, `${filename}.xlsx`)
    }

    /**
     * Export data to JSON
     */
    static toJSON(data: any[], filename: string) {
        if (!data || data.length === 0) {
            throw new Error('No data to export')
        }

        const jsonContent = JSON.stringify(data, null, 2)
        const blob = new Blob([jsonContent], { type: 'application/json' })
        saveAs(blob, `${filename}.json`)
    }

    /**
     * Format data for export (flatten nested objects)
     */
    static flattenData(data: any[]): any[] {
        return data.map((item) => this.flattenObject(item))
    }

    private static flattenObject(obj: any, prefix: string = ''): any {
        const flattened: any = {}

        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                const value = obj[key]
                const newKey = prefix ? `${prefix}.${key}` : key

                if (value && typeof value === 'object' && !Array.isArray(value) && !(value instanceof Date)) {
                    Object.assign(flattened, this.flattenObject(value, newKey))
                } else if (Array.isArray(value)) {
                    flattened[newKey] = value.join(', ')
                } else if (value instanceof Date) {
                    flattened[newKey] = value.toISOString()
                } else {
                    flattened[newKey] = value
                }
            }
        }

        return flattened
    }
}
