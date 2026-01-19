import { z } from 'zod'

/**
 * Purchase order status enum
 */
export const PurchaseOrderStatusSchema = z.enum([
    'DRAFT',
    'PENDING',
    'APPROVED',
    'RECEIVED',
    'CANCELLED'
])

/**
 * Purchase order item schema
 */
export const PurchaseOrderItemSchema = z.object({
    inventoryItemId: z.string().min(1, 'Inventory item is required'),
    quantity: z.number().positive('Quantity must be positive'),
    unitPrice: z.number().min(0, 'Unit price cannot be negative'),
    gstRate: z.number().min(0).max(100, 'GST rate must be between 0 and 100')
})

/**
 * Create purchase order schema
 */
export const CreatePurchaseOrderSchema = z.object({
    vendorId: z.string().min(1, 'Vendor is required'),
    expectedDeliveryDate: z.coerce.date().optional(),
    notes: z.string().optional(),
    items: z.array(PurchaseOrderItemSchema).min(1, 'At least one item is required')
}).refine(
    (data) => {
        // Validate expected delivery date is in the future
        if (data.expectedDeliveryDate) {
            return data.expectedDeliveryDate > new Date()
        }
        return true
    },
    {
        message: 'Expected delivery date must be in the future',
        path: ['expectedDeliveryDate']
    }
)

/**
 * Approve purchase order schema
 */
export const ApprovePurchaseOrderSchema = z.object({
    approvedBy: z.string().min(1, 'Approver is required')
})

/**
 * GRN item schema
 */
export const GRNItemSchema = z.object({
    purchaseOrderItemId: z.string().min(1, 'Purchase order item ID is required'),
    receivedQuantity: z.number().positive('Received quantity must be positive')
})

/**
 * Receive purchase order (GRN) schema
 */
export const ReceivePurchaseOrderSchema = z.object({
    grnNumber: z.string().min(1, 'GRN number is required'),
    receivedAt: z.coerce.date(),
    items: z.array(GRNItemSchema).min(1, 'At least one item is required'),
    notes: z.string().optional(),
    receivedBy: z.string().min(1, 'Receiver is required')
}).refine(
    (data) => {
        // Validate received date is not in the future
        return data.receivedAt <= new Date()
    },
    {
        message: 'Received date cannot be in the future',
        path: ['receivedAt']
    }
)

/**
 * Purchase order filters schema
 */
export const PurchaseOrderFiltersSchema = z.object({
    status: PurchaseOrderStatusSchema.optional(),
    vendorId: z.string().optional(),
    fromDate: z.coerce.date().optional(),
    toDate: z.coerce.date().optional()
})

/**
 * Cancel purchase order schema
 */
export const CancelPurchaseOrderSchema = z.object({
    reason: z.string().min(10, 'Cancellation reason must be at least 10 characters')
})

/**
 * Update purchase order schema (DRAFT only)
 */
export const UpdatePurchaseOrderSchema = z.object({
    vendorId: z.string().optional(),
    expectedDeliveryDate: z.coerce.date().optional(),
    notes: z.string().optional()
})

/**
 * Validation helper function
 */
export function validateRequest<T>(
    schema: z.ZodSchema<T>,
    data: unknown
): { success: true; data: T } | { success: false; error: string } {
    try {
        const validated = schema.parse(data)
        return { success: true, data: validated }
    } catch (error) {
        if (error instanceof z.ZodError) {
            const errorMessage = error.errors
                .map((err) => `${err.path.join('.')}: ${err.message}`)
                .join(', ')
            return { success: false, error: errorMessage }
        }
        return { success: false, error: 'Validation failed' }
    }
}
