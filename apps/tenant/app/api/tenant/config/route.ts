import { NextRequest, NextResponse } from "next/server";
import { TenantConfigurationService } from "@/lib/services/tenant-configuration-service";
import { getCurrentUser } from "@/auth";

export async function GET(req: NextRequest) {
    try {
        const user = await getCurrentUser();

        if (!user) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const config = await TenantConfigurationService.getLocalizationConfig(user.tenantId);

        return NextResponse.json(config);
    } catch (error) {
        console.error("[TENANT_CONFIG_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
