import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDiagnosticTenantContext } from "@healthai/database";
import { withRateLimit, RateLimitPresets } from "@healthai/services";
import { CreateLabTestSchema, validateRequest } from "@/lib/validation/schemas";
import { z } from "zod";

async function getHandler(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { db } = await getDiagnosticTenantContext(user.tenantId);

    const tests = await db.labTest.findMany({
      where: {
        tenantId: user.tenantId,
      },
      include: {
        equipment: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json(tests);
  } catch (error) {
    console.error("Error fetching lab tests:", error);
    return NextResponse.json(
      { error: "Failed to fetch lab tests" },
      { status: 500 },
    );
  }
}

async function postHandler(request: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();

    // Validate request body
    const validation = validateRequest(CreateLabTestSchema, body);
    if (!validation.success) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    const data = validation.data;
    const { db } = await getDiagnosticTenantContext(user.tenantId);

    // Extract equipmentId to use relation instead
    const { equipmentId, ...restData } = data;
    const createData: any = {
      tenantId: user.tenantId,
      ...restData,
    };

    // Use equipment relation if equipmentId is provided
    if (equipmentId) {
      createData.equipment = { connect: { id: equipmentId } };
    }

    const test = await db.labTest.create({
      data: createData,
    });

    return NextResponse.json(test, { status: 201 });
  } catch (error) {
    console.error("Error creating lab test:", error);
    return NextResponse.json(
      { error: "Failed to create lab test" },
      { status: 500 },
    );
  }
}

export const GET = withRateLimit(getHandler, RateLimitPresets.general);
export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
