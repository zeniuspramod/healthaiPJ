import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";

import {
  PackageService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";
import { getDiagnosticTenantContext } from "@healthai/database";

async function putHandler(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      name,
      category,
      description,
      discountPercent,
      testIds,
      isActive,
      b2bPrice,
    } = body;

    const updatedPackage = await PackageService.updatePackage(
      user.tenantId,
      id,
      {
        name,
        category,
        description,
        discountPercent,
        isActive,
        b2bPrice,
        testIds,
      },
    );

    return NextResponse.json(updatedPackage);
  } catch (error: any) {
    console.error("Error updating package:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update package" },
      { status: 500 },
    );
  }
}

async function deleteHandler(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const { id } = await context.params;
    const user = await getCurrentUser();
    if (!user?.tenantId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await PackageService.deletePackage(user.tenantId, id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting package:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete package" },
      { status: 500 },
    );
  }
}

// Apply rate limiting: 100 requests per 15 minutes for general CRUD operations
export const PUT = withRateLimit(putHandler, RateLimitPresets.general);
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.general);
