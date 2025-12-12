import { z } from 'zod'

/**
 * Certification validation schemas
 */

export const createCertificationSchema = z.object({
    staffMemberId: z.string().min(1, 'Staff member ID is required'),
    name: z.string().min(1, 'Certification name is required').max(200),
    issuingOrganization: z.string().min(1, 'Issuing organization is required').max(200),
    issueDate: z.string().or(z.date()),
    expiryDate: z.string().or(z.date()).optional(),
    certificateNumber: z.string().min(1, 'Certificate number is required'),
    status: z.enum(['active', 'expired', 'pending-renewal']).default('active'),
})

export const updateCertificationSchema = createCertificationSchema.partial().omit({ staffMemberId: true })

export const certificationQuerySchema = z.object({
    staffMemberId: z.string().optional(),
    status: z.enum(['active', 'expired', 'pending-renewal']).optional(),
    page: z.string().optional(),
    limit: z.string().optional(),
})

export type CreateCertificationInput = z.infer<typeof createCertificationSchema>
export type UpdateCertificationInput = z.infer<typeof updateCertificationSchema>
export type CertificationQueryInput = z.infer<typeof certificationQuerySchema>
