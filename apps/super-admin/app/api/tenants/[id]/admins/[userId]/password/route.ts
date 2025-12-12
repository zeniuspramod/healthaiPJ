import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { TenantAdminPasswordService } from '@/lib/services/tenant-admin-password-service'
import { prisma } from '@/lib/db'
import { DatabaseEncryptionService } from '@/lib/services/database-encryption-service'

/**
 * GET /api/tenants/[id]/admins/[userId]/password
 * Get password information for tenant administrator
 * Requirements: 5.2, 5.6
 */
export const GET = withSuperAdmin(async (request: NextRequest, context: any) => {
  try {
    const params = await context.params
    const tenantId = params.id
    const userId = params.userId

    if (!tenantId || !userId) {
      return NextResponse.json(
        {
          error: {
            code: "MISSING_PARAMETERS",
            message: "Tenant ID and User ID are required",
          },
        },
        { status: 400 }
      )
    }

    // Get administrator information
    const admin = await TenantAdminPasswordService.getTenantAdminById(tenantId, userId)
    
    if (!admin) {
      return NextResponse.json(
        {
          error: {
            code: "NOT_FOUND",
            message: "Administrator not found",
          },
        },
        { status: 404 }
      )
    }

    // Check for temporary password
    const tempPassword = await prisma.tenantAdminTemporaryPassword.findUnique({
      where: {
        tenantId_userId: {
          tenantId,
          userId
        }
      },
      select: {
        encryptedPassword: true,
        expiresAt: true,
        isUsed: true,
        usedAt: true,
        createdAt: true
      }
    })

    let passwordInfo: any = {
      adminName: `${admin.firstName} ${admin.lastName}`,
      adminEmail: admin.email,
      hasTemporaryPassword: false
    }

    if (tempPassword && !tempPassword.isUsed) {
      try {
        // Decrypt the temporary password
        const encryptedData = DatabaseEncryptionService.deserialize(tempPassword.encryptedPassword)
        const decryptedPassword = DatabaseEncryptionService.decrypt(encryptedData)
        
        const isExpired = new Date() > tempPassword.expiresAt
        
        passwordInfo = {
          ...passwordInfo,
          hasTemporaryPassword: true,
          temporaryPassword: decryptedPassword,
          passwordExpiresAt: tempPassword.expiresAt.toISOString(),
          passwordCreatedAt: tempPassword.createdAt.toISOString(),
          isExpired
        }
      } catch (decryptError) {
        console.error('Failed to decrypt temporary password:', decryptError)
        // Don't expose decryption errors to client
        passwordInfo.hasTemporaryPassword = false
      }
    }

    return NextResponse.json(passwordInfo)
  } catch (error) {
    console.error('Error fetching password information:', error)
    const message = error instanceof Error ? error.message : 'Failed to fetch password information'
    return NextResponse.json(
      {
        error: {
          code: "INTERNAL_ERROR",
          message,
        },
      },
      { status: 500 }
    )
  }
})