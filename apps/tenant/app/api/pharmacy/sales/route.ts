import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDbClient } from "@/lib/db-client"
import { 
    getApiConfig, 
    logError, 
    logInfo, 
    createErrorResponse, 
    createSuccessResponse,
    createLogContext 
} from "@/lib/utils/api-utils"

export async function POST(req: NextRequest) {
    const logContext = createLogContext(req, null, 'CREATE_PHARMACY_SALE', 'pharmacy_transaction')
    let patientId: string | undefined, items: any[] | undefined; // Declare outside try block for catch access
    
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
        const prisma = await getDbClient()
        
        // Get platform configuration for tax rate
        const config = await getApiConfig(tenantId)

        // Use transaction to ensure data consistency
        const result = await prisma.$transaction(async (tx: any) => {
            // Check stock availability and get medication details
            const medicationDetails = []
            for (const item of items!) {
                const medication = await tx.medication.findUnique({
                    where: { id: item.medicationId },
                })

                if (!medication) {
                    throw new Error(`Medication not found: ${item.medicationId}`)
                }

                if (medication.tenantId !== tenantId) {
                    throw new Error("Unauthorized access to medication")
                }

                // Check stock availability
                if (medication.stockQuantity < item.quantity) {
                    throw new Error(
                        `Insufficient stock for ${medication.name}. Available: ${medication.stockQuantity}, Requested: ${item.quantity}`
                    )
                }

                // Check if medication is expired
                if (new Date(medication.expiryDate) < new Date()) {
                    throw new Error(`Medication ${medication.name} has expired`)
                }

                // Check if medication is out of stock
                if (medication.status === "out-of-stock") {
                    throw new Error(`Medication ${medication.name} is out of stock`)
                }

                medicationDetails.push({
                    ...medication,
                    requestedQuantity: item.quantity,
                })
            }

            // Calculate totals
            let subtotal = 0
            const transactionItems = medicationDetails.map((med: any, index: number) => {
                const itemTotal = med.unitPrice * med.requestedQuantity
                subtotal += itemTotal
                return {
                    medicationId: med.id,
                    medicationName: med.name,
                    batchNumber: items![index].batchNumber || null,
                    quantity: med.requestedQuantity,
                    unitPrice: med.unitPrice,
                    total: itemTotal,
                }
            })

            const taxRate = config.defaultTaxRate
            const tax = subtotal * taxRate
            const total = subtotal + tax

            // Create pharmacy transaction
            const transaction = await tx.pharmacyTransaction.create({
                data: {
                    tenantId,
                    patientId,
                    dispensedBy: session.user.id,
                    prescriptionOrderId: prescriptionId || null,
                    transactionDate: new Date(),
                    transactionType: transactionType || "sale",
                    subtotal,
                    tax,
                    total,
                    paymentMethod,
                    paymentStatus: "completed",
                    notes: notes || null,
                    items: {
                        create: transactionItems,
                    },
                },
                include: {
                    items: true,
                    patient: true,
                    dispensedByUser: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            email: true,
                        },
                    },
                },
            })

            // Update medication stock and create stock movements
            for (const med of medicationDetails) {
                const newStockQuantity = (med as any).stockQuantity - (med as any).requestedQuantity

                // Determine new status
                let newStatus = "in-stock"
                if (newStockQuantity === 0) {
                    newStatus = "out-of-stock"
                } else if (newStockQuantity <= (med as any).reorderLevel) {
                    newStatus = "low-stock"
                }

                // Update medication stock
                await tx.medication.update({
                    where: { id: (med as any).id },
                    data: {
                        stockQuantity: newStockQuantity,
                        status: newStatus,
                    },
                })

                // Create stock movement record
                await tx.stockMovement.create({
                    data: {
                        tenantId,
                        medicationId: (med as any).id,
                        type: "sale",
                        quantity: -(med as any).requestedQuantity, // Negative for sale
                        reason: `Sale - Transaction #${transaction.id.substring(0, 8)}`,
                        performedBy: session.user.id,
                    },
                })
            }

            return transaction
        })

        // Log successful transaction
        await logInfo('PHARMACY_SALE_CREATED', `Sale created for patient ${patientId}`, {
            ...logContext,
            entityId: result.id,
            transactionAmount: result.total,
            itemCount: items.length,
        })

        return createSuccessResponse(result, 201)
    } catch (error: any) {
        await logError('PHARMACY_SALE_ERROR', error, {
            ...logContext,
            patientId,
            itemCount: items?.length,
        })
        
        return createErrorResponse(
            error.message || "Failed to create sale",
            500
        )
    }
}
