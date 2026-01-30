import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getDbClient } from "@/lib/db-client";
import { ORSchedulingAgent } from "@/lib/ai/agents/or-scheduling-agent";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session) return new NextResponse("Unauthorized", { status: 401 });

        const body = await req.json();
        const { patientId, requestedTime, surgeryType } = body;

        const agent = new ORSchedulingAgent();
        const context = {
            patientId,
            tenantId: session.user.tenantId,
            requestedTime,
            surgeryType
        };

        const result = await agent.evaluate(context);

        const db = await getDbClient();
        // Log Decision
        await db.clinicalDecision.create({
            data: {
                tenantId: session.user.tenantId,
                agentType: "or_scheduling",
                agentVersion: result.metadata.agentVersion,
                patientId,
                recommendation: result.recommendation,
                confidenceScore: result.confidenceScore,
                rationale: result.rationale as any,
                riskLevel: result.riskLevel,
                decision: "PENDING",
                clinicianId: session.user.id,
            }
        });

        return NextResponse.json(result);
    } catch (error) {
        console.error("[AI_OR_SCHEDULING]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
