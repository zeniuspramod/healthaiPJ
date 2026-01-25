import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { PaymentService } from "@healthai/services";
import { z } from "zod";

// SECTION 1: VALIDATION SCHEMAS
const VerifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1, "Razorpay order ID is required"),
  razorpay_payment_id: z.string().min(1, "Razorpay payment ID is required"),
  razorpay_signature: z.string().min(1, "Razorpay signature is required"),
  orderId: z.string().min(1, "Order ID is required"),
  patientId: z.string().min(1, "Patient ID is required"),
});

// SECTION 2: HANDLER FUNCTION
export async function POST(request: NextRequest) {
  // 1. Authentication
  const user = await getCurrentUser();
  if (!user?.tenantId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // 2. Validation
    const body = await request.json();
    const validated = VerifyPaymentSchema.parse(body);

    // 3. Service call
    const payment = await PaymentService.verifyRazorpayPayment(
      user.tenantId,
      {
        razorpay_order_id: validated.razorpay_order_id,
        razorpay_payment_id: validated.razorpay_payment_id,
        razorpay_signature: validated.razorpay_signature,
        orderId: validated.orderId,
        patientId: validated.patientId,
      },
      user.id,
    );

    // 4. Response
    return NextResponse.json({
      success: true,
      paymentId: validated.razorpay_payment_id,
    });
  } catch (error: any) {
    console.error("Error verifying payment:", error);

    // Map service errors to HTTP status codes
    if (error.message.includes("Invalid payment signature")) {
      return NextResponse.json(
        { error: "Invalid payment signature" },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: error.message || "Failed to verify payment" },
      { status: 500 },
    );
  }
}

// SECTION 3: TEMPLATE CHECKLIST
// [x] Uses service layer (no raw DB)
// [x] Uses getDiagnosticTenantContext in service
// [x] Validation schemas defined
// [x] Proper error handling
// [x] API contract unchanged
