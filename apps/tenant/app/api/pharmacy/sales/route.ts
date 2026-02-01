import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import {
  getApiConfig,
  logError,
  logInfo,
  createErrorResponse,
  createSuccessResponse,
  createLogContext,
} from "@/lib/utils/api-utils"
import { TenantPharmacyService } from "@/lib/services/tenant-pharmacy-service"

export async function POST(req: NextRequest) {
  const logContext = createLogContext(req, null, "CREATE_PHARMACY_SALE", "pharmacy_transaction")
  let patientId: string | undefined, items: any[] | undefined // Declare outside try block for catch access

  try {
    const session = await auth()
    if (!session?.user) {
      return createErrorResponse("Unauthorized", 401)
    }

    // Update log context with session info
    Object.assign(logContext, {
      tenantId: session.user.tenantId,
      userId: session.user.id,
    })

    const body = await req.json()
    patientId = body.patientId
    items = body.items
    const { paymentMethod, notes, prescriptionId, transactionType } = body

    // Validation
    if (!patientId) {
      return createErrorResponse("Patient is required", 400)
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return createErrorResponse("At least one medication is required", 400)
    }

    if (!paymentMethod) {
      return createErrorResponse("Payment method is required", 400)
    }

    // Validate each item
    for (const item of items) {
      if (!item.medicationId || !item.quantity || item.quantity <= 0) {
        return createErrorResponse("Invalid medication or quantity", 400)
      }
    }

    const tenantId = session.user.tenantId

    // Get platform configuration for tax rate
    const config = await getApiConfig(tenantId)

    // Create sale using service
    const result = await TenantPharmacyService.createSale(tenantId, session.user.id, {
      patientId,
      items,
      paymentMethod,
      notes,
      prescriptionId,
      transactionType,
      taxRate: config.defaultTaxRate,
    })

    // Log successful transaction
    await logInfo("PHARMACY_SALE_CREATED", `Sale created for patient ${patientId}`, {
      ...logContext,
      entityId: result.id,
      transactionAmount: result.total,
      itemCount: items.length,
    })

    return createSuccessResponse(result, 201)
  } catch (error: any) {
    await logError("PHARMACY_SALE_ERROR", error, {
      ...logContext,
      patientId,
      itemCount: items?.length,
    })

    return createErrorResponse(error.message || "Failed to create sale", 500)
  }
}
