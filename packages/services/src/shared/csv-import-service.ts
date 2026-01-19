import Papa from 'papaparse'

export interface CSVImportConfig {
    requiredColumns: string[]
    optionalColumns?: string[]
    columnMappings?: Record<string, string> // CSV column -> DB field
    validators?: Record<string, (value: any) => boolean>
}

export interface CSVImportError {
    row: number
    field: string
    value: any
    message: string
}

export interface CSVParseResult<T = any> {
    data: T[]
    errors: CSVImportError[]
    totalRows: number
}

export class CSVImportService {
    /**
     * Parse CSV file
     */
    static async parseCSV<T = any>(
        file: File | string,
        config: CSVImportConfig
    ): Promise<CSVParseResult<T>> {
        return new Promise(async (resolve, reject) => {
            const errors: CSVImportError[] = []
            const validData: T[] = []

            // If file is a File object (from FormData), read its content first
            let fileContent: string
            if (typeof file === 'string') {
                fileContent = file
            } else {
                // Read File object content as text
                try {
                    fileContent = await file.text()
                } catch (error) {
                    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
                    reject(new Error(`Failed to read file: ${errorMessage}`))
                    return
                }
            }

            Papa.parse(fileContent, {
                header: true,
                skipEmptyLines: true,
                transformHeader: (header: string) => {
                    // Trim and normalize headers
                    return header.trim()
                },
                complete: (results) => {
                    const totalRows = results.data.length

                    // Validate each row
                    results.data.forEach((row: any, index: number) => {
                        const rowNumber = index + 2 // +2 because: +1 for header, +1 for 1-based indexing
                        const rowErrors = this.validateRow(row, rowNumber, config)

                        if (rowErrors.length > 0) {
                            errors.push(...rowErrors)
                        } else {
                            // Map columns if mappings provided
                            const mappedRow = config.columnMappings
                                ? this.mapColumns(row, config.columnMappings)
                                : row

                            validData.push(mappedRow as T)
                        }
                    })

                    resolve({
                        data: validData,
                        errors,
                        totalRows
                    })
                },
                error: (error: Error) => {
                    reject(new Error(`CSV parsing failed: ${error.message}`))
                }
            })
        })
    }

    /**
     * Validate a single row
     */
    private static validateRow(
        row: any,
        rowNumber: number,
        config: CSVImportConfig
    ): CSVImportError[] {
        const errors: CSVImportError[] = []

        // Check required columns
        config.requiredColumns.forEach((column) => {
            const value = row[column]
            if (value === undefined || value === null || value === '') {
                errors.push({
                    row: rowNumber,
                    field: column,
                    value,
                    message: `Required field '${column}' is missing or empty`
                })
            }
        })

        // Run custom validators
        if (config.validators) {
            Object.entries(config.validators).forEach(([field, validator]) => {
                const value = row[field]
                if (value !== undefined && value !== null && value !== '') {
                    try {
                        if (!validator(value)) {
                            errors.push({
                                row: rowNumber,
                                field,
                                value,
                                message: `Invalid value for field '${field}'`
                            })
                        }
                    } catch (error: any) {
                        errors.push({
                            row: rowNumber,
                            field,
                            value,
                            message: `Validation error: ${error.message}`
                        })
                    }
                }
            })
        }

        return errors
    }

    /**
     * Map CSV columns to database fields
     */
    private static mapColumns(
        row: any,
        mappings: Record<string, string>
    ): any {
        const mapped: any = {}

        Object.entries(row).forEach(([csvColumn, value]) => {
            const dbField = mappings[csvColumn] || csvColumn
            mapped[dbField] = value
        })

        return mapped
    }

    /**
     * Detect duplicates based on match fields
     */
    static detectDuplicates<T extends Record<string, any>>(
        newData: T[],
        existingData: T[],
        matchFields: string[]
    ): {
        duplicates: T[]
        unique: T[]
    } {
        const duplicates: T[] = []
        const unique: T[] = []

        newData.forEach((newItem) => {
            const isDuplicate = existingData.some((existingItem) => {
                return matchFields.every((field) => {
                    const newValue = String(newItem[field] || '').toLowerCase().trim()
                    const existingValue = String(existingItem[field] || '').toLowerCase().trim()
                    return newValue === existingValue && newValue !== ''
                })
            })

            if (isDuplicate) {
                duplicates.push(newItem)
            } else {
                unique.push(newItem)
            }
        })

        return { duplicates, unique }
    }

    /**
     * Generate CSV template
     */
    static generateTemplate(
        columns: Array<{ name: string; example?: string }>,
        filename: string
    ): Blob {
        const headers = columns.map(c => c.name)
        const exampleRow = columns.map(c => c.example || '')

        const csv = Papa.unparse({
            fields: headers,
            data: [exampleRow]
        })

        return new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    }

    /**
     * Validate email format
     */
    static isValidEmail(email: string): boolean {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        return emailRegex.test(email)
    }

    /**
     * Validate phone number (Indian format)
     */
    static isValidPhone(phone: string): boolean {
        // Remove all non-digit characters
        const cleaned = phone.replace(/\D/g, '')

        // Check if it's a valid Indian phone number
        // Should be 10 digits or 12 digits (with country code 91)
        return cleaned.length === 10 || (cleaned.length === 12 && cleaned.startsWith('91'))
    }

    /**
     * Normalize phone number
     */
    static normalizePhone(phone: string): string {
        const cleaned = phone.replace(/\D/g, '')

        // If it's 10 digits, add +91
        if (cleaned.length === 10) {
            return `+91${cleaned}`
        }

        // If it's 12 digits starting with 91, add +
        if (cleaned.length === 12 && cleaned.startsWith('91')) {
            return `+${cleaned}`
        }

        return phone
    }
}
