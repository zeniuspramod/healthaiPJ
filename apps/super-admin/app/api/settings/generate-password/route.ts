import { NextRequest, NextResponse } from 'next/server'
import { getCurrentUser } from '@/lib/auth'
import { PasswordManagementService } from '@/lib/services/password-management-service'
import { z } from 'zod'

/**
 * Password Generation Utility API
 * 
 * POST /api/settings/generate-password - Generate secure passwords
 * 
 * Requirements: 2.2, 2.3, 2.5
 */

// Validation schema for password generation options
const generatePasswordSchema = z.object({
  length: z.number().min(8).max(128).optional(),
  count: z.number().min(1).max(10).optional(),
  type: z.enum(['super-admin', 'tenant-admin', 'custom']).optional(),
  options: z.object({
    includeUppercase: z.boolean().optional(),
    includeLowercase: z.boolean().optional(),
    includeNumbers: z.boolean().optional(),
    includeSpecialChars: z.boolean().optional(),
    excludeSimilarChars: z.boolean().optional(),
    excludeAmbiguousChars: z.boolean().optional()
  }).optional()
})

/**
 * POST /api/settings/generate-password
 * Generate secure passwords with various options
 */
export async function POST(request: NextRequest) {
  try {
    // Verify authentication
    const session = await getCurrentUser()
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Parse and validate request body
    const body = await request.json()
    const validationResult = generatePasswordSchema.safeParse(body)
    
    if (!validationResult.success) {
      return NextResponse.json(
        { 
          error: 'Validation failed',
          details: validationResult.error.issues
        },
        { status: 400 }
      )
    }

    const { 
      length, 
      count = 1, 
      type = 'super-admin', 
      options 
    } = validationResult.data

    let passwords: string[]

    try {
      if (type === 'super-admin') {
        // Generate super admin passwords with default secure settings
        passwords = Array.from({ length: count }, () => 
          PasswordManagementService.generateSuperAdminPassword()
        )
      } else if (type === 'tenant-admin') {
        // Generate tenant admin passwords with default settings
        passwords = Array.from({ length: count }, () => 
          PasswordManagementService.generateTenantAdminPassword()
        )
      } else {
        // Generate custom passwords with specified options
        const generationOptions = {
          length: length || 16,
          includeUppercase: options?.includeUppercase ?? true,
          includeLowercase: options?.includeLowercase ?? true,
          includeNumbers: options?.includeNumbers ?? true,
          includeSpecialChars: options?.includeSpecialChars ?? true,
          excludeSimilarChars: options?.excludeSimilarChars ?? false,
          excludeAmbiguousChars: options?.excludeAmbiguousChars ?? false
        }

        passwords = PasswordManagementService.generatePasswordOptions(count, generationOptions)
      }

      // Validate generated passwords
      const validatedPasswords = passwords.map(password => {
        const validation = type === 'super-admin' 
          ? PasswordManagementService.validateSuperAdminPassword(password)
          : type === 'tenant-admin'
          ? PasswordManagementService.validateTenantAdminPassword(password)
          : PasswordManagementService.validatePasswordStrength(password)

        return {
          password,
          strength: {
            score: validation.score,
            isValid: validation.isValid,
            feedback: validation.feedback
          }
        }
      })

      return NextResponse.json({
        success: true,
        passwords: validatedPasswords,
        count: passwords.length,
        type
      })

    } catch (generationError) {
      return NextResponse.json(
        { 
          error: 'Password generation failed',
          details: generationError instanceof Error ? generationError.message : 'Unknown error'
        },
        { status: 400 }
      )
    }

  } catch (error) {
    console.error('Error generating passwords:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
