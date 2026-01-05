
import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getManagementClient } from "@healthai/services";

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser();
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const countryCode = searchParams.get('countryCode');

        if (!countryCode) {
            return new NextResponse("Country Code is required", { status: 400 });
        }

        const managementClient = getManagementClient();

        // Match either by Country ID or Country Code
        // But schema relates State to Country via countryCode.
        // Let's assume input is Code (e.g. "IN", "US") or Name (e.g. "India").
        // Since seed script uses Codes "IN", "US", etc. and Name "India", but State table has `countryCode` field which references `Country.code`.
        // So we should search by `countryCode`.

        // If the frontend passes Name, we might need to resolve it, but let's assume Code for now 
        // as the OrganizationSettingsTab uses `code` or `name` as value.
        // The wizard uses Names "USA". My Seed uses "US".
        // OrganizationSettingsTab maps `c.code || c.name`.
        // I should ensure OrganizationSettingsTab passes the CODE.

        const states = await managementClient.state.findMany({
            where: {
                countryCode: countryCode
            },
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(states);
    } catch (error) {
        console.error("[MASTER_STATES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
