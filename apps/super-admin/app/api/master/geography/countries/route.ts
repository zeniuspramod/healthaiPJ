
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
        const countries = await managementClient.country.findMany({
            orderBy: { name: 'asc' }
        });

        return NextResponse.json(countries);
    } catch (error) {
        console.error("[MASTER_COUNTRIES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
