import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  withRateLimit,
  RateLimitPresets,
  HomeCollectionService,
  MessageQueueService,
} from "@healthai/services";
import { z } from "zod";

/**
 * PATCH /api/home-collection/status
 * Update home collection appointment status
 *
 * Request Body:
 * {
 *   appointmentId: string - ID of the appointment to update
 *   status: 'scheduled' | 'en_route' | 'collected' | 'cancelled' - New status
 *   barcodeNumber?: string - Required for 'collected' status
 *   cancellationReason?: string - Required for 'cancelled' status
 * }
 *
 * Response:
 * {
 *   success: boolean
 *   appointment: AppointmentWithDetails
 *   labOrder?: {
 *     id: string
 *     orderNumber: string
 *     barcodeNumber: string | null
 *     status: string
 *   }
 * }
 *
 * Rate Limit: 30 requests/minute (sensitive operation)
 */

// Validation schema
const statusUpdateSchema = z
  .object({
    appointmentId: z.string().min(1, "Appointment ID is required"),
    status: z.enum(["scheduled", "en_route", "collected", "cancelled"], {
      errorMap: () => ({
        message:
          "Status must be one of: scheduled, en_route, collected, cancelled",
      }),
    }),
    barcodeNumber: z.string().optional(),
    cancellationReason: z.string().optional(),
  })
  .refine(
    (data) => {
      // Barcode required for 'collected' status
      if (data.status === "collected" && !data.barcodeNumber) {
        return false;
      }
      return true;
    },
    {
      message: 'Barcode number is required when status is "collected"',
      path: ["barcodeNumber"],
    },
  )
  .refine(
    (data) => {
      // Cancellation reason required for 'cancelled' status
      if (data.status === "cancelled" && !data.cancellationReason) {
        return false;
      }
      return true;
    },
    {
      message: 'Cancellation reason is required when status is "cancelled"',
      path: ["cancellationReason"],
    },
  );

async function patchHandler(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !user.tenantId) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    // Parse request body
    const body = await req.json();

    // Validate request body
    const validation = statusUpdateSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation error",
          details: validation.error.errors.map((err) => ({
            field: err.path.join("."),
            message: err.message,
          })),
        },
        { status: 400 },
      );
    }

    const { appointmentId, status, barcodeNumber, cancellationReason } =
      validation.data;

    // Prepare metadata
    const metadata: {
      barcodeNumber?: string;
      collectedAt?: Date;
      cancellationReason?: string;
    } = {};

    if (status === "collected" && barcodeNumber) {
      metadata.barcodeNumber = barcodeNumber;
      metadata.collectedAt = new Date();
    }

    if (status === "cancelled" && cancellationReason) {
      metadata.cancellationReason = cancellationReason;
    }

    // Call HomeCollectionService to update status
    const updatedAppointment =
      await HomeCollectionService.updateCollectionStatus(
        user.tenantId,
        appointmentId,
        status,
        metadata,
      );

    // Queue patient notification based on status
    try {
      const { getDiagnosticTenantContext } = await import("@healthai/database");
      const { db } = await getDiagnosticTenantContext(user.tenantId);

      // Fetch patient details
      const appointment = await db.appointment.findFirst({
        where: {
          id: appointmentId,
          tenantId: user.tenantId,
        },
        include: {
          patient: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              phone: true,
              whatsappConsent: true,
            },
          },
          homeCollectionSlot: {
            select: {
              timeWindow: true,
              areaName: true,
              phlebotomist: {
                select: {
                  firstName: true,
                  lastName: true,
                  phone: true,
                },
              },
            },
          },
        },
      });

      if (appointment && appointment.patient && appointment.patient.phone) {
        const patient = appointment.patient;
        const patientName = `${patient.firstName} ${patient.lastName}`;
        const appointmentDate = appointment.appointmentDate.toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
          },
        );

        let message = "";
        let shouldSendNotification = false;

        // Create notification message based on status
        if (status === "en_route") {
          shouldSendNotification = true;
          const phlebotomistName = appointment.homeCollectionSlot?.phlebotomist
            ? `${appointment.homeCollectionSlot.phlebotomist.firstName} ${appointment.homeCollectionSlot.phlebotomist.lastName}`
            : "our phlebotomist";

          message =
            `Hello ${patientName},\n\n` +
            `${phlebotomistName} is on the way to collect your sample.\n\n` +
            `Appointment Date: ${appointmentDate}\n` +
            `Time: ${appointment.homeCollectionSlot?.timeWindow || appointment.appointmentTime}\n\n` +
            `Please keep your prescription and ID ready.\n\n` +
            `Thank you!`;
        } else if (status === "collected") {
          shouldSendNotification = true;
          message =
            `Hello ${patientName},\n\n` +
            `Your sample has been collected successfully.\n\n` +
            `Sample Barcode: ${barcodeNumber}\n` +
            `Collection Date: ${appointmentDate}\n\n` +
            `Your reports will be ready within 24-48 hours.\n` +
            `You will be notified once the reports are available.\n\n` +
            `Thank you!`;
        } else if (status === "cancelled") {
          shouldSendNotification = true;
          message =
            `Hello ${patientName},\n\n` +
            `Your home collection appointment for ${appointmentDate} has been cancelled.\n\n` +
            `Reason: ${cancellationReason}\n\n` +
            `To reschedule, please contact us or book a new appointment through our portal.\n\n` +
            `We apologize for any inconvenience.\n\n` +
            `Thank you!`;
        }

        // Queue notification if needed
        if (shouldSendNotification && message) {
          // Determine channel based on WhatsApp consent
          const channel = patient.whatsappConsent ? "whatsapp" : "sms";

          await MessageQueueService.queueMessage(user.tenantId, {
            recipientType: "patient",
            recipientId: patient.id,
            phone: patient.phone,
            channel,
            messageType: "transactional",
            content: message,
            priority: 7, // Higher priority for status updates
          });
        }
      }
    } catch (notificationError) {
      // Log notification error but don't fail the status update
      console.error("Failed to queue patient notification:", notificationError);
    }

    // Fetch lab order details for response
    let labOrder = null;
    if (
      updatedAppointment.labOrders &&
      updatedAppointment.labOrders.length > 0
    ) {
      const firstLabOrder = updatedAppointment.labOrders[0];
      labOrder = {
        id: firstLabOrder.id,
        orderNumber: firstLabOrder.orderNumber,
        barcodeNumber: firstLabOrder.barcodeNumber || null,
        status: firstLabOrder.status,
      };
    }

    // Return success response
    return NextResponse.json(
      {
        success: true,
        appointment: updatedAppointment,
        labOrder,
      },
      {
        status: 200,
      },
    );
  } catch (error: any) {
    console.error("Error updating collection status:", error);
    return NextResponse.json(
      { error: error.message || "Internal server error" },
      { status: 500 },
    );
  }
}

export const PATCH = withRateLimit(patchHandler, RateLimitPresets.sensitive);
