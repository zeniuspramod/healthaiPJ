/**
 * Test Parameter Management Service
 * Handles parameter definitions, validation, and reference ranges
 */

import { getDiagnosticTenantContext } from '@healthai/database'

export interface CreateParameterInput {
    testId: string
    code: string
    name: string
    displayOrder?: number
    dataType: 'numeric' | 'text' | 'boolean' | 'select'
    unit?: string
    minValue?: number
    maxValue?: number
    decimalPlaces?: number
    allowedValues?: string[] // Will be JSON stringified
    groupName?: string
    isMandatory?: boolean
    isCritical?: boolean
}

export interface UpdateParameterInput {
    name?: string
    displayOrder?: number
    unit?: string
    minValue?: number
    maxValue?: number
    decimalPlaces?: number
    allowedValues?: string[]
    groupName?: string
    isMandatory?: boolean
    isCritical?: boolean
}

export interface ReferenceRangeInput {
    gender?: 'male' | 'female' | null
    ageMin?: number
    ageMax?: number
    minValue?: number
    maxValue?: number
    textValue?: string
    interpretation?: string
}

export class TestParameterService {
    /**
     * Create a new test parameter
     */
    static async createParameter(tenantId: string, data: CreateParameterInput) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameter.create({
            data: {
                tenantId,
                testId: data.testId,
                code: data.code,
                name: data.name,
                displayOrder: data.displayOrder || 0,
                dataType: data.dataType,
                unit: data.unit,
                minValue: data.minValue,
                maxValue: data.maxValue,
                decimalPlaces: data.decimalPlaces || 2,
                allowedValues: data.allowedValues ? JSON.stringify(data.allowedValues) : null,
                groupName: data.groupName,
                isMandatory: data.isMandatory !== undefined ? data.isMandatory : true,
                isCritical: data.isCritical || false
            },
            include: {
                referenceRanges: true
            }
        })
    }

    /**
     * Update a test parameter
     */
    static async updateParameter(parameterId: string, tenantId: string, data: UpdateParameterInput) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameter.update({
            where: { id: parameterId },
            data: {
                name: data.name,
                displayOrder: data.displayOrder,
                unit: data.unit,
                minValue: data.minValue,
                maxValue: data.maxValue,
                decimalPlaces: data.decimalPlaces,
                allowedValues: data.allowedValues ? JSON.stringify(data.allowedValues) : undefined,
                groupName: data.groupName,
                isMandatory: data.isMandatory,
                isCritical: data.isCritical
            },
            include: {
                referenceRanges: true
            }
        })
    }

    /**
     * Delete a test parameter
     */
    static async deleteParameter(parameterId: string, tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameter.delete({
            where: { id: parameterId }
        })
    }

    /**
     * Get all parameters for a test
     */
    static async getParametersByTest(tenantId: string, testId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameter.findMany({
            where: {
                tenantId,
                testId
            },
            include: {
                referenceRanges: true
            },
            orderBy: {
                displayOrder: 'asc'
            }
        })
    }

    /**
     * Add a reference range to a parameter
     */
    static async addReferenceRange(parameterId: string, tenantId: string, range: ReferenceRangeInput) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameterReferenceRange.create({
            data: {
                parameterId,
                gender: range.gender,
                ageMin: range.ageMin,
                ageMax: range.ageMax,
                minValue: range.minValue,
                maxValue: range.maxValue,
                textValue: range.textValue,
                interpretation: range.interpretation
            }
        })
    }

    /**
     * Update a reference range
     */
    static async updateReferenceRange(rangeId: string, tenantId: string, range: ReferenceRangeInput) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameterReferenceRange.update({
            where: { id: rangeId },
            data: {
                gender: range.gender,
                ageMin: range.ageMin,
                ageMax: range.ageMax,
                minValue: range.minValue,
                maxValue: range.maxValue,
                textValue: range.textValue,
                interpretation: range.interpretation
            }
        })
    }

    /**
     * Delete a reference range
     */
    static async deleteReferenceRange(rangeId: string, tenantId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        return await db.testParameterReferenceRange.delete({
            where: { id: rangeId }
        })
    }

    /**
     * Get appropriate reference range for patient demographics
     */
    static async getReferenceRange(parameterId: string, tenantId: string, age?: number, gender?: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const ranges = await db.testParameterReferenceRange.findMany({
            where: { parameterId }
        })

        // Find best matching range
        for (const range of ranges) {
            // Check gender match
            if (range.gender && gender && range.gender !== gender) {
                continue
            }

            // Check age match
            if (age !== undefined) {
                if (range.ageMin !== null && age < range.ageMin) continue
                if (range.ageMax !== null && age > range.ageMax) continue
            }

            return range
        }

        // Return first range if no specific match
        return ranges[0] || null
    }

    /**
     * Validate a parameter value
     */
    static async validateValue(
        parameterId: string,
        tenantId: string,
        value: string,
        patientAge?: number,
        patientGender?: string
    ): Promise<{ isValid: boolean; flag?: string; isCritical?: boolean; message?: string }> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const parameter = await db.testParameter.findUnique({
            where: { id: parameterId },
            include: { referenceRanges: true }
        })

        if (!parameter) {
            return { isValid: false, message: 'Parameter not found' }
        }

        // Validate based on data type
        if (parameter.dataType === 'numeric') {
            const numValue = parseFloat(value)
            if (isNaN(numValue)) {
                return { isValid: false, message: 'Invalid numeric value' }
            }

            // Check min/max constraints
            if (parameter.minValue !== null && numValue < parameter.minValue) {
                return { isValid: false, message: `Value below minimum (${parameter.minValue})` }
            }
            if (parameter.maxValue !== null && numValue > parameter.maxValue) {
                return { isValid: false, message: `Value above maximum (${parameter.maxValue})` }
            }

            // Get reference range and calculate flag
            const range = await this.getReferenceRange(parameterId, tenantId, patientAge, patientGender)
            if (range && range.minValue !== null && range.maxValue !== null) {
                let flag: string | undefined
                let isCritical = false

                if (numValue < range.minValue) {
                    flag = 'L'
                    // Check if critically low
                    if (parameter.isCritical && numValue < range.minValue * 0.5) {
                        flag = 'LL'
                        isCritical = true
                    }
                } else if (numValue > range.maxValue) {
                    flag = 'H'
                    // Check if critically high
                    if (parameter.isCritical && numValue > range.maxValue * 2) {
                        flag = 'HH'
                        isCritical = true
                    }
                }

                return { isValid: true, flag, isCritical }
            }

            return { isValid: true }
        }

        if (parameter.dataType === 'select' && parameter.allowedValues) {
            const allowed = JSON.parse(parameter.allowedValues)
            if (!allowed.includes(value)) {
                return { isValid: false, message: `Value must be one of: ${allowed.join(', ')}` }
            }
        }

        return { isValid: true }
    }

    /**
     * Bulk create parameters for a test
     */
    static async bulkCreateParameters(tenantId: string, testId: string, parameters: CreateParameterInput[]) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const created = []
        for (const param of parameters) {
            const result = await this.createParameter(tenantId, { ...param, testId })
            created.push(result)
        }

        return created
    }
}
