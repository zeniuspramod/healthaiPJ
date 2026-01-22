import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  DiscountService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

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
      type,
      value,
      minOrderValue,
      applicableTests,
      validFrom,
      validTo,
      isActive,
      maxUsagePerPatient,
    } = body;

    const updatedDiscount = await DiscountService.updateDiscount(
      user.tenantId,
      id,
      {
        name,
        type,
        value,
        minOrderValue,
        applicableTests,
        validFrom: validFrom ? new Date(validFrom) : undefined,
        validTo: validTo ? new Date(validTo) : undefined,
        maxUsagePerPatient,
        ...(isActive !== undefined && { isActive }),
      } as any,
    );

    return NextResponse.json(updatedDiscount);
  } catch (error: any) {
    console.error("Error updating discount:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update discount" },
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

    await DiscountService.deactivateDiscount(user.tenantId, id);

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting discount:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete discount" },
      { status: 500 },
    );
  }
}

// Apply rate limiting: 100 requests per 15 minutes for general CRUD operations
export const PUT = withRateLimit(putHandler, RateLimitPresets.general);
export const DELETE = withRateLimit(deleteHandler, RateLimitPresets.general);
