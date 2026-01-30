import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { getDbClient } from "@/lib/db-client";
import { BedManagementAgent } from "@/lib/ai/agents/bed-management-agent";

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session) return new NextResponse("Unauthorized", { status: 401 });

        const body = await req.json();
        const { patientId, targetBedId, patientTags } = body;

        const db = await getDbClient();
        const agent = new BedManagementAgent();
        const context = {
            patientId,
            tenantId: session.user.tenantId,
            targetBed: { id: targetBedId }, // Mock bed object
            patientTags
        };

        const result = await agent.evaluate(context);

        // Log Decision
        await db.clinicalDecision.create({
            data: {
                tenantId: session.user.tenantId,
                agentType: "bed_management",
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
        console.error("[AI_BED_MGMT]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
