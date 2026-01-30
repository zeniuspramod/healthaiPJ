import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getDbClient } from "@/lib/db-client";
import { DischargeAgent } from "@/lib/ai/agents/discharge-agent";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session) return new NextResponse("Unauthorized", { status: 401 });

        const body = await req.json();
        const { patientId } = body;

        if (!patientId) return new NextResponse("Missing patientId", { status: 400 });

        // 1. Run Agent
        const agent = new DischargeAgent();
        const context = {
            patientId,
            tenantId: session.user.tenantId,
            userRole: session.user.role,
            // In real app, fetch more patient data here
        };

        const result = await agent.evaluate(context);

        const db = await getDbClient();
        // 2. Log to Audit Trail (ClinicalDecision)
        await db.clinicalDecision.create({
            data: {
                tenantId: session.user.tenantId,
                agentType: "discharge",
                agentVersion: result.metadata.agentVersion,
                modelVersion: result.metadata.modelVersion,
                patientId,
                recommendation: result.recommendation,
                confidenceScore: result.confidenceScore,
                rationale: result.rationale as any, // Cast to any for JSON
                riskLevel: result.riskLevel,
                decision: "PENDING", // Initial state
                clinicianId: session.user.id,
            }
        });

        return NextResponse.json(result);
    } catch (error) {
        console.error("[AI_DISCHARGE]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
