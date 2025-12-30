import { NextRequest, NextResponse } from "next/server";
import { getManagementClient } from "@healthai/services";

// Allow unauthenticated access for public signup
export async function GET(req: NextRequest) {
    try {
        const managementClient = getManagementClient();
        const orgTypes = await managementClient.organizationType.findMany({
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(orgTypes);
    } catch (error) {
        console.error("[ORG_TYPES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
