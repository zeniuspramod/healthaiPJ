import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getDbClient } from "@/lib/db-client";
import { EDTriageAgent } from "@/lib/ai/agents/ed-triage-agent";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session) return new NextResponse("Unauthorized", { status: 401 });

        const body = await req.json();
        const { patientId, vitals, chiefComplaint } = body;

        // 1. Run Agent
        const agent = new EDTriageAgent();
        const context = {
            patientId,
            tenantId: session.user.tenantId,
            vitals,
            chiefComplaint
        };

        const result = await agent.evaluate(context);

        const db = await getDbClient();
        // 2. Log Decision
        if (patientId) {
            await db.clinicalDecision.create({
                data: {
                    tenantId: session.user.tenantId,
                    agentType: "triage",
                    agentVersion: result.metadata.agentVersion,
                    modelVersion: result.metadata.modelVersion,
                    patientId,
                    recommendation: result.recommendation,
                    confidenceScore: result.confidenceScore,
                    rationale: result.rationale as any,
                    riskLevel: result.riskLevel,
                    decision: "PENDING",
                    clinicianId: session.user.id,
                }
            });
        }

        return NextResponse.json(result);
    } catch (error) {
        console.error("[AI_TRIAGE]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
