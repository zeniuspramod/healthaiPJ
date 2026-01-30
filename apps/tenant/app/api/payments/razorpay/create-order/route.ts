/**
 * Razorpay Order Creation API
 * POST /api/payments/razorpay/create-order
 * 
 * Creates a Razorpay order for payment
 */

import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { 
    getEnvironmentConfig, 
    logError, 
    logInfo, 
    createErrorResponse, 
    createSuccessResponse,
    createLogContext 
} from "@/lib/utils/api-utils"

export async function POST(request: NextRequest) {
    const logContext = createLogContext(request, null, 'CREATE_RAZORPAY_ORDER', 'payment_order')
    let amount, currency, receipt; // Declare outside try block for catch access
    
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

        const body = await request.json()
        amount = body.amount
        currency = body.currency || "INR"
        receipt = body.receipt
        const notes = body.notes

        // Get environment configuration
        const envConfig = getEnvironmentConfig()

        if (!envConfig.razorpayApiKey || !envConfig.razorpaySecretKey) {
            // Return mock order for development/demo
            await logInfo('RAZORPAY_MOCK_ORDER', 'Razorpay keys not configured, returning mock order', {
                ...logContext,
                amount,
                currency,
                receipt,
            })
            
            return createSuccessResponse({
                id: `order_mock_${Date.now()}`,
                entity: "order",
                amount: amount,
                amount_paid: 0,
                amount_due: amount,
                currency: currency,
                receipt: receipt,
                status: "created",
                notes: notes,
                created_at: Date.now(),
                // Demo mode indicator
                demo_mode: true,
            })
        }

        // Create order with Razorpay API
        const razorpayApiUrl = process.env.RAZORPAY_API_URL || "https://api.razorpay.com/v1"
        const razorpayResponse = await fetch(`${razorpayApiUrl}/orders`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Basic ${Buffer.from(
                    `${envConfig.razorpayApiKey}:${envConfig.razorpaySecretKey}`
                ).toString("base64")}`,
            },
            body: JSON.stringify({
                amount,
                currency,
                receipt,
                notes,
            }),
        })

        if (!razorpayResponse.ok) {
            const errorData = await razorpayResponse.json()
            
            await logError('RAZORPAY_ORDER_ERROR', errorData, {
                ...logContext,
                amount,
                currency,
                receipt,
                razorpayStatus: razorpayResponse.status,
            })
            
            return createErrorResponse(
                errorData.error?.description || "Failed to create Razorpay order",
                400
            )
        }

        const orderData = await razorpayResponse.json()
        
        // Log successful order creation
        await logInfo('RAZORPAY_ORDER_CREATED', `Razorpay order created: ${orderData.id}`, {
            ...logContext,
            entityId: orderData.id,
            amount,
            currency,
            receipt,
        })
        
        return createSuccessResponse(orderData)
    } catch (error) {
        await logError('RAZORPAY_ORDER_CREATION_ERROR', error, {
            ...logContext,
            amount,
            currency,
            receipt,
        })
        
        return createErrorResponse("Failed to create payment order", 500)
    }
}
