import { NextRequest, NextResponse } from "next/server";
import { getManagementClient } from "@healthai/services";

// Allow unauthenticated access for public signup
export async function GET(req: NextRequest) {
    try {
        const managementClient = getManagementClient();
        const countries = await managementClient.country.findMany({
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(countries);
    } catch (error) {
        console.error("[COUNTRIES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
