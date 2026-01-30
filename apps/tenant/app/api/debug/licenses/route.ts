import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { LicenseValidationService } from "@healthai/services"
import { TenantConfigurationService } from "@/lib/services/tenant-configuration-service"

export async function GET(request: NextRequest) {
    try {
        const session = await auth()
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const tenantId = session.user.tenantId

        // Get licenses from LicenseValidationService
        const licenses = await LicenseValidationService.getActiveLicenses(tenantId)
        
        // Get tenant config
        const config = await TenantConfigurationService.getHydratedConfig(tenantId)

        // Check specific features
        const hasLaboratory = await LicenseValidationService.hasFeature(tenantId, 'laboratory')
        const hasModuleLaboratory = await LicenseValidationService.hasFeature(tenantId, 'module_laboratory')

        return NextResponse.json({
            tenantId,
            licenses: licenses.map(l => ({
                id: l.id,
                key: l.key,
                name: l.name,
                isActive: l.isActive,
                category: l.category
            })),
            configModules: config.modules,
            featureChecks: {
                'laboratory': hasLaboratory,
                'module_laboratory': hasModuleLaboratory
            }
        })
    } catch (error) {
        console.error("[DEBUG_LICENSES]", error)
        return NextResponse.json({ 
            error: "Failed to fetch license info",
            details: error instanceof Error ? error.message : String(error)
        }, { status: 500 })
    }
}
