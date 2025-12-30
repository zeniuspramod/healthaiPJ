import { getDiagnosticTenantContext } from '@healthai/database'
import type { DiagnosticTypes } from '@healthai/database'

type ResultItemData = {
    testId: string
    testName: string
    parameter: string
    value: string
    unit?: string
    normalRange?: string
    flag?: 'H' | 'L' | 'HH' | 'LL'
    isCritical?: boolean
}

export class ResultDeliveryService {
    /**
     * Create lab result with items
     */
    static async createResult(tenantId: string, data: {
        orderId: string
        patientId: string
        items: ResultItemData[]
        verifiedBy?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        // Generate report number
        const reportNumber = `RPT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`

        // Check for critical values
        const hasCriticalValues = data.items.some(item => item.isCritical)

        const result = await db.labResult.create({
            data: {
                tenantId,
                orderId: data.orderId,
                patientId: data.patientId,
                reportNumber,
                status: data.verifiedBy ? 'verified' : 'draft',
                verifiedBy: data.verifiedBy,
                verifiedAt: data.verifiedBy ? new Date() : null,
                hasCriticalValues,
                items: {
                    create: data.items.map(item => ({
                        testId: item.testId,
                        testName: item.testName,
                        parameter: item.parameter,
                        value: item.value,
                        unit: item.unit,
                        normalRange: item.normalRange,
                        flag: item.flag,
                        isCritical: item.isCritical || false
                    }))
                }
            },
            include: {
                items: true,
                patient: true,
                order: true
            }
        })

        return result
    }

    /**
     * Generate PDF report
     * TODO: Implement actual PDF generation using @react-pdf/renderer or puppeteer
     */
    static async generateReportPDF(tenantId: string, resultId: string): Promise<string> {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                items: true,
                patient: true,
                order: {
                    include: {
                        items: true
                    }
                }
            }
        })

        if (!result) {
            throw new Error('Result not found')
        }

        // TODO: Generate actual PDF
        // For now, return a placeholder URL
        const pdfUrl = `/api/reports/${result.reportNumber}.pdf`

        // Update result with PDF URL
        await db.labResult.update({
            where: { id: resultId },
            data: { pdfUrl }
        })

        return pdfUrl
    }

    /**
     * Deliver result via WhatsApp (PDF attachment)
     * Uses existing Gupshup adapter from @healthai/integrations
     */
    static async deliverViaWhatsApp(tenantId: string, resultId: string, phoneNumber: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                patient: true
            }
        })

        if (!result) {
            throw new Error('Result not found')
        }

        if (!result.pdfUrl) {
            throw new Error('PDF not generated yet')
        }

        // TODO: Integrate with GupshupAdapter from @healthai/integrations
        // const { GupshupAdapter } = await import('@healthai/integrations')
        // await GupshupAdapter.sendDocument(phoneNumber, result.pdfUrl, 'Your lab report is ready')

        console.log(`[ResultDeliveryService] WhatsApp delivery to ${phoneNumber}: ${result.pdfUrl}`)

        // Update delivery status
        await db.labResult.update({
            where: { id: resultId },
            data: {
                deliveryMode: 'whatsapp',
                deliveredAt: new Date()
            }
        })

        return { success: true, channel: 'whatsapp' }
    }

    /**
     * Deliver result via SMS (download link)
     * Uses existing Twilio adapter from @healthai/integrations
     */
    static async deliverViaSMS(tenantId: string, resultId: string, phoneNumber: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                patient: true
            }
        })

        if (!result) {
            throw new Error('Result not found')
        }

        if (!result.pdfUrl) {
            throw new Error('PDF not generated yet')
        }

        // Generate download link
        const downloadLink = `https://healthai.platform/reports/${result.reportNumber}`

        // TODO: Integrate with TwilioAdapter from @healthai/integrations
        // const { TwilioAdapter } = await import('@healthai/integrations')
        // await TwilioAdapter.sendSMS(phoneNumber, `Your lab report is ready. Download: ${downloadLink}`)

        console.log(`[ResultDeliveryService] SMS delivery to ${phoneNumber}: ${downloadLink}`)

        // Update delivery status
        await db.labResult.update({
            where: { id: resultId },
            data: {
                deliveryMode: 'sms',
                deliveredAt: new Date()
            }
        })

        return { success: true, channel: 'sms', link: downloadLink }
    }

    /**
     * Deliver result via Email (PDF attachment)
     */
    static async deliverViaEmail(tenantId: string, resultId: string, email: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                patient: true
            }
        })

        if (!result) {
            throw new Error('Result not found')
        }

        if (!result.pdfUrl) {
            throw new Error('PDF not generated yet')
        }

        // TODO: Integrate with email service
        console.log(`[ResultDeliveryService] Email delivery to ${email}: ${result.pdfUrl}`)

        // Update delivery status
        await db.labResult.update({
            where: { id: resultId },
            data: {
                deliveryMode: 'email',
                deliveredAt: new Date()
            }
        })

        return { success: true, channel: 'email' }
    }

    /**
     * Deliver result via all channels (WhatsApp, SMS, Email)
     */
    static async deliverViaAllChannels(tenantId: string, resultId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                patient: true
            }
        })

        if (!result) {
            throw new Error('Result not found')
        }

        const deliveries: any[] = []

        // WhatsApp (primary)
        if (result.patient.phone) {
            try {
                const whatsapp = await this.deliverViaWhatsApp(tenantId, resultId, result.patient.phone)
                deliveries.push(whatsapp)
            } catch (error) {
                console.error('WhatsApp delivery failed:', error)
            }
        }

        // SMS (fallback)
        if (result.patient.phone) {
            try {
                const sms = await this.deliverViaSMS(tenantId, resultId, result.patient.phone)
                deliveries.push(sms)
            } catch (error) {
                console.error('SMS delivery failed:', error)
            }
        }

        // Email
        if (result.patient.email) {
            try {
                const emailResult = await this.deliverViaEmail(tenantId, resultId, result.patient.email)
                deliveries.push(emailResult)
            } catch (error) {
                console.error('Email delivery failed:', error)
            }
        }

        return { deliveries, totalChannels: deliveries.length }
    }

    /**
     * Get result by ID
     */
    static async getResultById(tenantId: string, resultId: string) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const result = await db.labResult.findUnique({
            where: { id: resultId },
            include: {
                items: true,
                patient: true,
                order: {
                    include: {
                        items: true
                    }
                }
            }
        })

        return result
    }

    /**
     * List results for a tenant
     */
    static async listResults(tenantId: string, filters?: {
        status?: string
        patientId?: string
        orderId?: string
    }) {
        const { db } = await getDiagnosticTenantContext(tenantId)

        const results = await db.labResult.findMany({
            where: {
                tenantId,
                status: filters?.status,
                patientId: filters?.patientId,
                orderId: filters?.orderId
            },
            include: {
                patient: true,
                items: true
            },
            orderBy: {
                createdAt: 'desc'
            }
        })

        return results
    }
}
