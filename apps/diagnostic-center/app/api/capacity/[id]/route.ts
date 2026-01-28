import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  CapacityService,
  withRateLimit,
  RateLimitPresets,
} from "@healthai/services";

/**
 * PUT /api/capacity/[id]
 * Update capacity block
 */
async function putHandler(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await req.json();
    const {
      totalCapacity,
      status,
      blockReason,
      isActive,
      availableCapacity,
      scheduledCount,
      walkinCount,
    } = body;

    // Get current block to validate
    const currentBlock = await CapacityService.findById(user.tenantId, id);

    if (!currentBlock) {
      return new NextResponse("Capacity block not found", { status: 404 });
    }

    // Validation: Cannot reduce capacity below scheduled count
    if (
      totalCapacity !== undefined &&
      totalCapacity < currentBlock.scheduledCount
    ) {
      return NextResponse.json(
        {
          error: `Cannot reduce capacity below scheduled count (${currentBlock.scheduledCount})`,
        },
        { status: 400 },
      );
    }

    // Calculate new available capacity if totalCapacity is being updated
    const newAvailableCapacity =
      totalCapacity !== undefined
        ? totalCapacity - currentBlock.scheduledCount - currentBlock.walkinCount
        : availableCapacity;

    // Update block using service
    const updatedBlock = await CapacityService.update(user.tenantId, id, {
      totalCapacity,
      status,
      blockReason,
      isActive,
      availableCapacity: newAvailableCapacity,
      scheduledCount,
      walkinCount,
    });

    return NextResponse.json(updatedBlock);
  } catch (error: any) {
    console.error("Error updating capacity block:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

/**
 * DELETE /api/capacity/[id]
 * Delete capacity block
 */
async function deleteHandler(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    const { id } = await params;

    // Get current block to validate
    const currentBlock = await CapacityService.findById(user.tenantId, id);

    if (!currentBlock) {
      return new NextResponse("Capacity block not found", { status: 404 });
    }

    // Validation: Cannot delete if has appointments
    if (currentBlock.scheduledCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete capacity block with ${currentBlock.scheduledCount} scheduled appointments`,
        },
        { status: 400 },
      );
    }

    // Delete block using service (soft delete)
    await CapacityService.delete(user.tenantId, id);

    return NextResponse.json({
      success: true,
      message: "Capacity block deleted",
    });
  } catch (error: any) {
    console.error("Error deleting capacity block:", error);
    return new NextResponse(error.message, { status: 500 });
  }
}

export const PUT = withRateLimit(putHandler, RateLimitPresets.userManagement);
export const DELETE = withRateLimit(
  deleteHandler,
  RateLimitPresets.userManagement,
);
