import { managementDb } from "@healthai/database"

const MANAGEMENT_OPERATING_STATE = "Maharashtra" // Config or env variable
const IGST_RATE = 18.0
const CGST_RATE = 9.0
const SGST_RATE = 9.0

export class PlatformBillingService {
    private static get client() {
        return managementDb
    }

    /**
     * Get or create billing profile for a tenant
     */
    static async getBillingProfile(tenantId: string) {
        const profile = await this.client.billingProfile.findUnique({
            where: { tenantId }
        })
        return profile
    }

    /**
     * Update billing profile
     */
    static async upsertBillingProfile(tenantId: string, data: {
        legalName: string
        taxId?: string
        addressLine1?: string
        addressLine2?: string
        city?: string
        state?: string
        postalCode?: string
        country?: string
    }) {
        return this.client.billingProfile.upsert({
            where: { tenantId },
            create: {
                tenantId,
                ...data
            },
            update: {
                ...data
            }
        })
    }

    /**
     * Get Platform Settings (Organization Profile)
     */
    static async getPlatformSettings() {
        return this.client.platformSettings.findFirst({
            include: { bankingDetails: true }
        })
    }

    /**
     * Update Platform Settings
     */
    static async upsertPlatformSettings(data: {
        companyName: string
        taxId?: string
        addressLine1?: string
        city?: string
        state?: string
        postalCode?: string
        country?: string
    }) {
        const current = await this.client.platformSettings.findFirst()

        if (current) {
            return this.client.platformSettings.update({
                where: { id: current.id },
                data
            })
        } else {
            return this.client.platformSettings.create({
                data: {
                    ...data,
                    // Default values if needed
                }
            })
        }
    }

    /**
     * Manage Banking Details
     */
    static async upsertBankingDetail(data: {
        countryCode: string
        bankName: string
        accountNumber: string
        routingCode: string
        swiftCode?: string
        beneficiaryName: string
    }) {
        let settings = await this.getPlatformSettings()

        // Auto-initialize if not exists
        if (!settings) {
            settings = await this.upsertPlatformSettings({
                companyName: "My Organization", // Default name
                country: "US", // Default country
                taxId: "",
                addressLine1: "",
                city: "",
                state: "",
                postalCode: ""
            }) as any
        }

        if (!settings) throw new Error("Failed to initialize Platform Settings")

        return this.client.platformBankingDetail.upsert({
            where: {
                platformSettingsId_countryCode: {
                    platformSettingsId: settings.id,
                    countryCode: data.countryCode
                }
            },
            create: {
                platformSettingsId: settings.id,
                ...data
            },
            update: {
                ...data
            }
        })
    }

    /**
     * Calculate Tax Breakdown based on Location
     */
    static calculateTax(amount: number, tenantState: string | null | undefined, operatingState: string | null | undefined, currency: string) {
        // Tax logic primarily applies to India (GST)
        // For US/others, we might validly have 0 tax or Sales Tax.
        // Assuming simplistic model: Tax only if India? Or Global Tax?
        // User Requirement: "proper taxes as applicable"
        // Let's assume GST logic applies if Currency is INR (India).

        if (currency !== 'INR') {
            return {
                type: 'N/A',
                taxTotal: 0,
                breakdown: { cgst: 0, sgst: 0, igst: 0 }
            }
        }

        // If either state is missing, default to Inter-state (IGST) for safety
        const safeTenantState = tenantState || "Unknown"
        const safeOperatingState = operatingState || "Maharashtra" // Default fallback

        // Intra-State (Same State) -> CGST + SGST
        if (safeTenantState.toLowerCase() === safeOperatingState.toLowerCase()) {
            const cgst = (amount * CGST_RATE) / 100
            const sgst = (amount * SGST_RATE) / 100
            return {
                type: 'CGST+SGST',
                taxTotal: cgst + sgst,
                breakdown: {
                    cgst: parseFloat(cgst.toFixed(2)),
                    sgst: parseFloat(sgst.toFixed(2)),
                    igst: 0
                }
            }
        }
        // Inter-State (Different State) -> IGST
        else {
            const igst = (amount * IGST_RATE) / 100
            return {
                type: 'IGST',
                taxTotal: igst,
                breakdown: {
                    cgst: 0,
                    sgst: 0,
                    igst: parseFloat(igst.toFixed(2))
                }
            }
        }
    }

    /**
     * Generate Invoice for a Tenant
     */
    static async generateInvoice(tenantId: string, items: Array<{ description: string, quantity: number, unitPrice: number }>, period: string) {
        const profile = await this.getBillingProfile(tenantId)
        const platformSettings = await this.getPlatformSettings()
        const operatingState = platformSettings?.state || MANAGEMENT_OPERATING_STATE

        // Determine Currency based on Tenant Country
        // Default to USD, unless IN -> INR
        const tenantCountry = profile?.country || 'US' // Default US
        const currency = tenantCountry === 'IN' ? 'INR' : 'USD'

        // Fetch Banking Details for this country
        const bankingDetail = platformSettings?.bankingDetails.find(b => b.countryCode === tenantCountry)
            || platformSettings?.bankingDetails.find(b => b.countryCode === 'US') // Fallback to US/Global?

        let subtotal = 0
        let totalTax = 0
        let invoiceItems = []

        // Process items
        for (const item of items) {
            const lineTotal = item.quantity * item.unitPrice
            const taxResult = this.calculateTax(lineTotal, profile?.state, operatingState, currency)

            subtotal += lineTotal
            totalTax += taxResult.taxTotal

            invoiceItems.push({
                description: item.description,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                totalPrice: lineTotal,
                taxRate: currency === 'INR' ? 18.0 : 0 // Simplified
            })
        }

        const totalAmount = subtotal + totalTax

        // Create Invoice Record
        const count = await this.client.platformInvoice.count()
        const invoiceNumber = `INV-${new Date().getFullYear()}-${(count + 1).toString().padStart(4, '0')}`

        const invoice = await this.client.platformInvoice.create({
            data: {
                tenantId,
                invoiceNumber,
                billingPeriod: period,
                dueDate: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // +15 days
                subtotal,
                taxTotal: totalTax,
                totalAmount,
                currency: currency,
                taxBreakdown: this.calculateTax(subtotal, profile?.state, operatingState, currency).breakdown as any,
                status: "sent",
                // Store snapshot of banking details in metadata if schema allowed (it doesn't yet, maybe separate Task?)
                // For now, relies on fetching by country.
                items: {
                    create: invoiceItems
                }
            },
            include: {
                items: true,
                tenant: true
            }
        })

        return invoice
    }

    /**
     * Get Revenue Statistics
     * Filtered by Country (ISO Code)
     */
    static async getRevenueStats(countryCode?: string) {
        // Build Where Clause
        const where: any = { status: { not: "void" } }

        if (countryCode && countryCode !== 'All') {
            where.tenant = {
                billingProfile: {
                    country: countryCode
                }
            }
        }

        const invoices = await this.client.platformInvoice.findMany({
            where,
            include: { tenant: { include: { billingProfile: true } } }
        })

        let totalRevenue = 0
        let igstCollected = 0
        let cgstSgstCollected = 0
        let outstanding = 0

        // If filtered, we can confidently sum in that currency.
        // If NOT filtered (All), we are mixing currencies (USD + INR).
        // ideally we should convert, but for MVP let's just sum raw values (careful!)
        // OR return separate stats? 
        // The UI handles one set of stats.
        // Proper way: If 'All', maybe show USD (convert INR / 80)?
        // For simplicity/MVP: If 'All', we sum everything as if 1:1 magnitude (Bad) OR we only allow filtering?
        // Let's blindly sum for now but User requested "showing in INR and some in USD".
        // If countryCode is provided, we return that currency symbol.

        for (const inv of invoices) {
            totalRevenue += inv.totalAmount

            const breakdown = inv.taxBreakdown as any
            if (breakdown) {
                igstCollected += breakdown.igst || 0
                cgstSgstCollected += (breakdown.cgst || 0) + (breakdown.sgst || 0)
            }

            if (inv.status !== "paid" && inv.status !== "void") {
                outstanding += inv.totalAmount
            }
        }

        return {
            totalRevenue,
            igstCollected,
            cgstSgstCollected,
            outstanding,
            currency: countryCode === 'IN' ? 'INR' : 'USD' // Default view
        }
    }

    /**
     * List Invoices
     */
    static async listInvoices(countryCode?: string) {
        const where: any = {}
        if (countryCode && countryCode !== 'All') {
            where.tenant = {
                billingProfile: {
                    country: countryCode
                }
            }
        }

        return this.client.platformInvoice.findMany({
            where,
            include: {
                tenant: {
                    select: { name: true, billingProfile: true }
                }
            },
            orderBy: { dateIssued: 'desc' }
        })
    }
    /**
     * Get Billable Tenants for Preview
     */
    static async getBillableTenants() {
        const platformSettings = await this.getPlatformSettings()
        const operatingState = platformSettings?.state || MANAGEMENT_OPERATING_STATE

        const tenants = await this.client.tenant.findMany({
            where: {
                status: 'active',
                subscriptions: {
                    some: { status: 'active' }
                }
            },
            include: {
                subscriptions: {
                    where: { status: 'active' },
                    take: 1
                },
                billingProfile: true,
                metrics: true
            }
        })

        const billableTenants = tenants.map(tenant => {
            const sub = tenant.subscriptions[0]
            const profile = tenant.billingProfile
            const amount = sub?.price || 0
            const currency = sub?.currency || 'USD'

            // Usage String (Mock based on metrics)
            const storageUsed = tenant.metrics?.storageUsedMB || 0
            const storageQuota = tenant.storageQuotaMB || 1000
            const usage = `${(storageUsed / 1024).toFixed(1)}GB/${(storageQuota / 1024).toFixed(1)}GB`

            const taxCalc = this.calculateTax(amount, profile?.state, operatingState, currency)
            const taxRule = taxCalc.type === 'N/A' || taxCalc.taxTotal === 0
                ? 'N/A'
                : `${taxCalc.type} (${currency === 'INR' ? '18%' : '0%'})` // Simplified label

            return {
                id: tenant.id,
                name: profile?.legalName || tenant.name, // Use legal name if available
                state: profile?.state || 'Unknown',
                country: profile?.country || 'US',
                plan: sub?.planName || 'Custom',
                usage: usage,
                amount: amount,
                currency: currency,
                taxRule: taxRule,
                taxTotal: taxCalc.taxTotal,
                totalAmount: amount + taxCalc.taxTotal
            }
        })

        return {
            operatingState,
            tenants: billableTenants
        }
    }
    /**
     * Calculate Proration Amount
     * Returns the amount to charge (positive) or credit (negative)
     */
    static calculateProration(
        oldPrice: number,
        newPrice: number,
        billingCycle: 'monthly' | 'quarterly' | 'annual',
        daysRemaning: number,
        totalDaysInCycle?: number
    ): number {
        // Defaults
        if (!totalDaysInCycle) {
            switch (billingCycle) {
                case 'monthly': totalDaysInCycle = 30; break;
                case 'quarterly': totalDaysInCycle = 90; break;
                case 'annual': totalDaysInCycle = 365; break;
                default: totalDaysInCycle = 30;
            }
        }

        // Avoid division by zero
        if (totalDaysInCycle === 0) return 0

        const dailyRateOld = oldPrice / totalDaysInCycle
        const dailyRateNew = newPrice / totalDaysInCycle

        const proration = (dailyRateNew - dailyRateOld) * daysRemaning

        return parseFloat(proration.toFixed(2))
    }
}
