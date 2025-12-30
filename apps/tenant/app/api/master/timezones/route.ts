import { NextRequest, NextResponse } from "next/server";
import { getManagementClient } from "@healthai/services";

// Allow unauthenticated access for public signup
export async function GET(req: NextRequest) {
    try {
        const managementClient = getManagementClient();
        const timezones = await managementClient.timezone.findMany({
            orderBy: { label: 'asc' }
        });

        return NextResponse.json(timezones);
    } catch (error) {
        console.error("[TIMEZONES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
