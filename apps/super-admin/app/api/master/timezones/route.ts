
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
        const timezones = await managementClient.timezone.findMany({
            orderBy: { label: 'asc' }
        });

        return NextResponse.json(timezones);
    } catch (error) {
        console.error("[MASTER_TIMEZONES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
