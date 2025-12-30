import { NextRequest, NextResponse } from "next/server";
import { getManagementClient } from "@healthai/services";

// Allow unauthenticated access for public signup
export async function GET(req: NextRequest) {
    try {
        const { searchParams } = new URL(req.url);
        const countryCode = searchParams.get('countryCode');

        if (!countryCode) {
            return new NextResponse("Country code required", { status: 400 });
        }

        const managementClient = getManagementClient();
        const states = await managementClient.state.findMany({
            where: { countryCode },
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(states);
    } catch (error) {
        console.error("[STATES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
