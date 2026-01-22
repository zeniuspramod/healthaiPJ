import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
  MessageQueueService,
} from "@healthai/services";

/**
 * POST /api/home-collection/assign-phlebotomist
 * Assign staff member to home collection appointments
 *
 * Request Body:
 * {
 *   appointmentIds: string[] - Array of appointment IDs to assign
 *   phlebotomistId: string - ID of the staff member to assign (any active user)
 * }
 *
 * Response:
 * {
 *   success: boolean
 *   message: string
 *   updatedCount: number
 * }
 *
 * Rate Limit: 30 requests/minute (sensitive operation)
 */
async function postHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Parse request body
    const body = await req.json();
    const { appointmentIds, phlebotomistId } = body;

    // Validate request body
    if (
      !appointmentIds ||
      !Array.isArray(appointmentIds) ||
      appointmentIds.length === 0
    ) {
      return NextResponse.json(
        { error: "appointmentIds is required and must be a non-empty array" },
        { status: 400 },
      );
    }

    if (!phlebotomistId || typeof phlebotomistId !== "string") {
      return NextResponse.json(
        { error: "phlebotomistId is required and must be a string (user ID)" },
        { status: 400 },
      );
    }

    // Call HomeCollectionService to assign phlebotomist
    const result = await HomeCollectionService.assignPhlebotomist(
      user.tenantId,
      appointmentIds,
      phlebotomistId,
    );

    // Queue WhatsApp notification to phlebotomist
    // Note: In a production system, you would fetch the phlebotomist's phone number
    // and appointment details to create a personalized message
    try {
      // Fetch phlebotomist details for notification
      const { getDiagnosticTenantContext } = await import("@healthai/database");
      const { db } = await getDiagnosticTenantContext(user.tenantId);

      const assignedUser = await db.user.findFirst({
        where: {
          id: phlebotomistId,
          tenantId: user.tenantId,
        },
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
        },
      });

      if (assignedUser && assignedUser.phone) {
        // Fetch appointment details for the notification
        const appointments = await db.appointment.findMany({
          where: {
            id: { in: appointmentIds },
            tenantId: user.tenantId,
          },
          include: {
            patient: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
            homeCollectionSlot: {
              select: {
                timeWindow: true,
                areaName: true,
              },
            },
          },
          take: 1, // Get first appointment for notification context
        });

        if (appointments.length > 0) {
          const firstAppointment = appointments[0];
          const appointmentDate =
            firstAppointment.appointmentDate.toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            });

          // Create notification message
          const message =
            `Hello ${assignedUser.firstName},\n\n` +
            `You have been assigned ${appointmentIds.length} home collection appointment${appointmentIds.length > 1 ? "s" : ""} ` +
            `for ${appointmentDate} in ${firstAppointment.homeCollectionSlot?.areaName || "your area"}.\n\n` +
            `Time: ${firstAppointment.homeCollectionSlot?.timeWindow || firstAppointment.appointmentTime}\n` +
            `Please check your dashboard for complete details.\n\n` +
            `Thank you!`;

          // Queue WhatsApp notification
          await MessageQueueService.queueMessage(user.tenantId, {
            recipientType: "patient", // Using 'patient' as recipientType since 'staff' might not be supported
            recipientId: phlebotomistId,
            phone: assignedUser.phone,
            channel: "whatsapp",
            messageType: "transactional",
            content: message,
            priority: 7, // Higher priority for staff notifications
          });
        }
      }
    } catch (notificationError) {
      // Log notification error but don't fail the assignment
      console.error("Failed to queue staff notification:", notificationError);
    }

    // Return success response
    return NextResponse.json(
      {
        success: true,
        message: `Successfully assigned staff member to ${result.updatedCount} appointment${result.updatedCount > 1 ? "s" : ""}`,
        updatedCount: result.updatedCount,
      },
      {
        status: 200,
      },
    );
  } catch (error: any) {
    console.error("Error assigning staff member:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const POST = withRateLimit(postHandler, RateLimitPresets.userManagement);
