import { z } from 'zod'

/**
 * Valid GST rates in India
 */
const VALID_GST_RATES = [0, 5, 12, 18, 28]

/**
 * Inventory category enum
 */
export const InventoryCategorySchema = z.enum([
    'reagent',
    'consumable',
    'equipment_part',
    'general_supply'
])

/**
 * Stock movement type enum
 */
export const StockMovementTypeSchema = z.enum([
    'IN',
    'OUT',
    'ADJUSTMENT',
    'WASTAGE',
    'RETURN'
])

/**
 * Base inventory item schema (without refinement)
 */
const BaseInventoryItemSchema = z.object({
    name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
    sku: z.string().min(1, 'SKU is required').max(50, 'SKU too long'),
    category: InventoryCategorySchema,
    subcategory: z.string().max(100).optional(),
    description: z.string().optional(),

    currentStock: z.number().min(0, 'Current stock cannot be negative').optional(),
    minStock: z.number().min(0, 'Minimum stock cannot be negative'),
    maxStock: z.number().min(0, 'Maximum stock cannot be negative').optional(),
    unit: z.string().min(1, 'Unit is required').max(20, 'Unit too long'),

    unitPrice: z.number().min(0, 'Unit price cannot be negative'),
    gstRate: z.number().refine(
        (val) => VALID_GST_RATES.includes(val),
        { message: `GST rate must be one of: ${VALID_GST_RATES.join(', ')}` }
    ),
    hsnCode: z.string().regex(/^[0-9]{6,8}$/, 'HSN code must be 6-8 digits').optional(),

    batchTracking: z.boolean().optional(),
    expiryTracking: z.boolean().optional(),

    vendorId: z.string().optional()
})

/**
 * Create inventory item schema (with refinement)
 */
export const CreateInventoryItemSchema = BaseInventoryItemSchema.refine(
    (data) => {
        if (data.maxStock && data.maxStock < data.minStock) {
            return false
        }
        return true
    },
    {
        message: 'Maximum stock cannot be less than minimum stock',
        path: ['maxStock']
    }
)

/**
 * Update inventory item schema (partial of base schema)
 */
export const UpdateInventoryItemSchema = BaseInventoryItemSchema.partial()

/**
 * Stock movement schema
 */
export const StockMovementSchema = z.object({
    inventoryItemId: z.string().min(1, 'Inventory item ID is required'),
    batchId: z.string().optional(),
    type: StockMovementTypeSchema,
    quantity: z.number().positive('Quantity must be positive'),
    referenceType: z.string().optional(),
    referenceId: z.string().optional(),
    reason: z.string().optional(),
    notes: z.string().optional(),
    performedBy: z.string().min(1, 'Performed by is required')
})

/**
 * Create batch schema
 */
export const CreateBatchSchema = z.object({
    inventoryItemId: z.string().min(1, 'Inventory item ID is required'),
    batchNumber: z.string().min(1, 'Batch number is required'),
    lotNumber: z.string().optional(),
    quantity: z.number().positive('Quantity must be positive'),
    manufacturingDate: z.coerce.date().optional(),
    expiryDate: z.coerce.date().optional(),
    unitCost: z.number().min(0, 'Unit cost cannot be negative')
}).refine(
    (data) => {
        if (data.expiryDate && data.manufacturingDate) {
            return data.expiryDate > data.manufacturingDate
        }
        return true
    },
    {
        message: 'Expiry date must be after manufacturing date',
        path: ['expiryDate']
    }
)

/**
 * Inventory filters schema
 */
export const InventoryFiltersSchema = z.object({
    category: InventoryCategorySchema.optional(),
    lowStock: z.coerce.boolean().optional(),
    expiringIn: z.coerce.number().int().positive().optional(),
    vendorId: z.string().optional()
})

/**
 * Base vendor schema
 */
const BaseVendorSchema = z.object({
    name: z.string().min(1, 'Name is required').max(255, 'Name too long'),
    code: z.string().min(1, 'Code is required').max(50, 'Code too long'),
    contactPerson: z.string().max(100).optional(),
    email: z.string().email('Invalid email format').optional().or(z.literal('')),
    phone: z.string()
        .regex(/^[0-9]{10}$/, 'Phone must be 10 digits')
        .optional()
        .or(z.literal('')),

    address: z.string().optional(),
    city: z.string().max(100).optional(),
    state: z.string().max(100).optional(),
    pincode: z.string()
        .regex(/^[0-9]{6}$/, 'Pincode must be 6 digits')
        .optional()
        .or(z.literal('')),

    gstNumber: z.string()
        .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST number format (e.g., 22AAAAA0000A1Z5)')
        .optional()
        .or(z.literal('')),
    panNumber: z.string()
        .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN number format (e.g., AAAAA0000A)')
        .optional()
        .or(z.literal('')),

    creditDays: z.number().int().min(0, 'Credit days cannot be negative').optional(),
    paymentTerms: z.string().optional()
})

/**
 * Create vendor schema (exported for API use)
 */
export const CreateVendorSchema = BaseVendorSchema

/**
 * Update vendor schema (partial of base schema)
 */
export const UpdateVendorSchema = BaseVendorSchema.partial()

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
