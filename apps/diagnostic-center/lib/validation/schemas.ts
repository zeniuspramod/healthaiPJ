/**
 * Validation Schemas for API Routes
 * 
 * Centralized Zod schemas for request validation across the application.
 * 
 * @example
 * import { ChangePasswordSchema } from '@/lib/validation/schemas'
 * 
 * const validated = ChangePasswordSchema.parse(requestBody)
 */

import { z } from 'zod'

// ═══════════════════════════════════════════════════════════
// AUTH SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * Change Password Request Schema
 */
export const ChangePasswordSchema = z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string()
        .min(8, 'Password must be at least 8 characters')
        .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
        .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
        .regex(/[0-9]/, 'Password must contain at least one number')
        .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character')
})

/**
 * MFA Setup Request Schema
 */
export const MFASetupSchema = z.object({
    secret: z.string().min(1, 'MFA secret is required'),
    token: z.string().length(6, 'MFA token must be 6 digits').regex(/^\d+$/, 'MFA token must be numeric')
})

// ═══════════════════════════════════════════════════════════
// USER SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * Create User Request Schema
 */
export const CreateUserSchema = z.object({
    email: z.string().email('Invalid email address'),
    firstName: z.string().min(1, 'First name is required').max(50, 'First name too long'),
    lastName: z.string().min(1, 'Last name is required').max(50, 'Last name too long'),
    phone: z.string()
        .regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format')
        .optional(),
    role: z.enum(['admin', 'doctor', 'radiologist', 'pathologist', 'technician', 'phlebotomist', 'receptionist', 'manager'], {
        errorMap: () => ({ message: 'Invalid role' })
    })
})

/**
 * Update User Request Schema
 */
export const UpdateUserSchema = z.object({
    firstName: z.string().min(1).max(50).optional(),
    lastName: z.string().min(1).max(50).optional(),
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/).optional(),
    role: z.enum(['admin', 'doctor', 'radiologist', 'pathologist', 'technician', 'phlebotomist', 'receptionist', 'manager']).optional(),
    isActive: z.boolean().optional()
})

/**
 * Reset Password Request Schema
 */
export const ResetPasswordSchema = z.object({
    userId: z.string().uuid('Invalid user ID')
})

// ═══════════════════════════════════════════════════════════
// PAYMENT SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * Create Payment Order Schema
 */
export const CreatePaymentOrderSchema = z.object({
    amount: z.number().positive('Amount must be positive'),
    currency: z.string().length(3, 'Currency must be 3 characters').default('INR'),
    orderId: z.string().min(1, 'Order ID is required'),
    customerName: z.string().min(1, 'Customer name is required'),
    customerEmail: z.string().email('Invalid email').optional(),
    customerPhone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number').optional()
})

/**
 * Verify Payment Schema
 */
export const VerifyPaymentSchema = z.object({
    razorpay_order_id: z.string().min(1, 'Order ID is required'),
    razorpay_payment_id: z.string().min(1, 'Payment ID is required'),
    razorpay_signature: z.string().min(1, 'Signature is required')
})

// ═══════════════════════════════════════════════════════════
// WEBHOOK SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * WhatsApp Webhook Schema (simplified - extend as needed)
 */
export const WhatsAppWebhookSchema = z.object({
    object: z.literal('whatsapp_business_account'),
    entry: z.array(z.object({
        id: z.string(),
        changes: z.array(z.any()) // Extend with specific change types as needed
    }))
})

// ═══════════════════════════════════════════════════════════
// LAB SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * Create Lab Test Request Schema
 */
export const CreateLabTestSchema = z.object({
    code: z.string().min(1, 'Code is required'),
    name: z.string().min(1, 'Name is required'),
    category: z.string().min(1, 'Category is required'),
    subCategory: z.string().optional().nullable(),
    mrp: z.number().nonnegative('MRP must be positive'),
    b2bPrice: z.number().nonnegative().optional().nullable(),
    homeCollectionCharge: z.number().nonnegative().default(0),
    sampleType: z.string().optional().nullable(),
    sampleVolume: z.string().optional().nullable(),
    container: z.string().optional().nullable(),
    turnaroundTime: z.number().int().positive().default(24),
    methodology: z.string().optional().nullable(),
    equipmentId: z.string().optional().nullable(),
    normalRangeMale: z.string().optional().nullable(),
    normalRangeFemale: z.string().optional().nullable(),
    normalRangeChild: z.string().optional().nullable(),
    unit: z.string().optional().nullable(),
    criticalValueMin: z.string().optional().nullable(),
    criticalValueMax: z.string().optional().nullable(),
    nablAccredited: z.boolean().default(false),
    capAccredited: z.boolean().default(false),
    ayushmanEligible: z.boolean().default(false),
    gstRate: z.number().min(0).max(100).default(5),
    hsnCode: z.string().optional().nullable(),
    requiresFasting: z.boolean().default(false),
    fastingHours: z.number().int().min(1).max(24).optional().nullable(),
    morningOnly: z.boolean().default(false),
    requiresConsent: z.boolean().default(false),
    // Scheduling Constraints (NEW - from TestConstraint merge)
    testingDuration: z.number().int().min(1).max(240).default(10),
    capacityWeight: z.number().int().min(1).max(10).default(1),
    instructions: z.string().optional().nullable(),
    isActive: z.boolean().default(true),
})


// ═══════════════════════════════════════════════════════════
// IMAGING SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * Create Imaging Service Request Schema
 */
export const CreateImagingServiceSchema = z.object({
    code: z.string().min(1, 'Code is required'),
    name: z.string().min(1, 'Name is required'),
    category: z.string().min(1, 'Category is required'),
    subCategory: z.string().optional().nullable(),
    mrp: z.number().nonnegative('MRP must be positive'),
    b2bPrice: z.number().nonnegative().optional().nullable(),
    duration: z.number().int().positive().default(30), // DEPRECATED: Use testingDuration instead
    testingDuration: z.number().int().min(1).max(240).default(30),
    turnaroundTime: z.number().int().positive().default(24),
    equipmentId: z.string().optional().nullable(),
    requiresFasting: z.boolean().default(false),
    morningOnly: z.boolean().default(false),
    requiresContrast: z.boolean().default(false),
    requiresConsent: z.boolean().default(false),
    // Scheduling Constraints (NEW - from TestConstraint merge)
    capacityWeight: z.number().int().min(1).max(10).default(2),
    radiationExposure: z.string().optional().nullable(),
    preparation: z.string().optional().nullable(),
    gstRate: z.number().min(0).max(100).default(5),
    hsnCode: z.string().optional().nullable(),
    isActive: z.boolean().default(true),
})


// ═══════════════════════════════════════════════════════════
// EQUIPMENT SCHEMAS
// ═══════════════════════════════════════════════════════════

/**
 * Create Equipment Request Schema
 */
export const CreateEquipmentSchema = z.object({
    name: z.string().min(1, 'Name is required'),
    code: z.string().optional().nullable(),
    type: z.string().min(1, 'Type is required'),
    manufacturer: z.string().optional().nullable(),
    model: z.string().optional().nullable(),
    serialNumber: z.string().optional().nullable(),
    status: z.string().default('ACTIVE'),
    location: z.string().optional().nullable(),
    department: z.string().optional().nullable(),
    purchaseDate: z.coerce.date().optional().nullable(),
    warrantyExpiry: z.coerce.date().optional().nullable(),
    lastServiceDate: z.coerce.date().optional().nullable(),
    nextServiceDate: z.coerce.date().optional().nullable(),
    requiresCalibration: z.boolean().default(false),
    calibrationFrequency: z.string().optional().nullable(),
    lastCalibrationDate: z.coerce.date().optional().nullable(),
    notes: z.string().optional().nullable(),
    isActive: z.boolean().default(true),
})

/**
 * Validate request body and return typed result
 * 
 * @param schema - Zod schema to validate against
 * @param data - Data to validate
 * @returns Validation result with typed data or error
 */
export function validateRequest<T extends z.ZodType>(
    schema: T,
    data: unknown
): { success: true; data: z.infer<T> } | { success: false; error: string } {
    try {
        const validated = schema.parse(data)
        return { success: true, data: validated }
    } catch (error) {
        if (error instanceof z.ZodError) {
            const firstError = error.errors[0]
            return {
                success: false,
                error: firstError.message
            }
        }
        return {
            success: false,
            error: 'Validation failed'
        }
    }
}
