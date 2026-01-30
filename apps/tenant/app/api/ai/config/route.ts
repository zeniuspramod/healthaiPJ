import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getDbClient } from "@/lib/db-client";

export async function GET(req: Request) {
    try {
        const session = await auth();
        if (!session) return new NextResponse("Unauthorized", { status: 401 });

        const db = await getDbClient();
        const agents = await db.agentSystem.findMany({
            where: { tenantId: session.user.tenantId }
        });

        return NextResponse.json(agents);
    } catch (error) {
        return new NextResponse("Internal Error", { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session) return new NextResponse("Unauthorized", { status: 401 });

        // Only admins can configure agents
        if (session.user.role !== "super_admin" && session.user.role !== "admin") {
            return new NextResponse("Forbidden", { status: 403 });
        }

        const body = await req.json();
        const { key, status, name, version } = body;

        const db = await getDbClient();
        const agent = await db.agentSystem.upsert({
            where: {
                tenantId_key: {
                    tenantId: session.user.tenantId,
                    key: key
                }
            },
            update: { status, version },
            create: {
                tenantId: session.user.tenantId,
                key,
                name,
                status,
                version
            }
        });

        return NextResponse.json(agent);
    } catch (error) {
        console.error("[AI_CONFIG]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
