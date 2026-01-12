
import { NextResponse } from "next/server"
import { 
    getEnvironmentConfig, 
    logError, 
    logInfo, 
    createErrorResponse, 
    createSuccessResponse 
} from "@/lib/utils/api-utils"

export async function GET(request: Request) {
    try {
        // Get environment configuration
        const envConfig = getEnvironmentConfig()

        const response = await fetch(`${envConfig.superAdminApiUrl}/subscription-plans?available=true`, {
            headers: {
                'x-super-admin-key': envConfig.superAdminApiKey,
                'Content-Type': 'application/json'
            },
            cache: 'no-store'
        })

        if (!response.ok) {
            await logError('SUBSCRIPTION_PLANS_FETCH_ERROR', 
                `Failed to fetch plans: ${response.status} ${response.statusText}`, 
                { 
                    superAdminUrl: envConfig.superAdminApiUrl,
                    status: response.status,
                    statusText: response.statusText,
                }
            )
            
            return createSuccessResponse({ plans: [] }, response.status)
        }

        const data = await response.json()
        
        await logInfo('SUBSCRIPTION_PLANS_FETCHED', 
            `Fetched ${data.plans?.length || 0} subscription plans`, 
            { planCount: data.plans?.length || 0 }
        )
        
        return createSuccessResponse(data)
    } catch (error) {
        await logError('SUBSCRIPTION_PLANS_ERROR', error, {})
        
        return createErrorResponse("Failed to load subscription plans", 500)
    }
}
