
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getManagementClient } from "@healthai/services";

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser();
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const managementClient = getManagementClient();
        const orgTypes = await managementClient.organizationType.findMany({
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(orgTypes);
    } catch (error) {
        console.error("[MASTER_ORG_TYPES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
