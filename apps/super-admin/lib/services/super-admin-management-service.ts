import { PasswordManagementService } from './password-management-service'
import { AuditService, sendSuperAdminWelcomeEmail } from '@healthai/services'
import { prisma as defaultPrisma } from '@/lib/db'

/**
 * Super Administrator Management Service
 * 
 * Provides comprehensive CRUD operations for super administrator accounts
 * including creation, status management, and password reset functionality.
 * 
 * Requirements: 1.5, 4.2, 4.3, 4.6
 */

export interface CreateSuperAdminRequest {
  email: string
  firstName: string
  lastName: string
  phone?: string
  passwordOption: 'generate' | 'custom'
  customPassword?: string
  createdBy: string
}

export interface CreateSuperAdminResponse {
  success: boolean
  admin?: {
    id: string
    email: string
    firstName: string
    lastName: string
    phone?: string
    isActive: boolean
    createdAt: Date
  }
  password?: string // Only returned when password is generated or email sending is disabled
  error?: string
}

export interface SuperAdminListItem {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  isActive: boolean
  lastLoginAt?: Date
  passwordChangedAt?: Date
  createdAt: Date
  createdBy?: string
  createdByName?: string
}

export interface PasswordResetOptions {
  generatePassword?: boolean
  customPassword?: string
  resetById: string
}

export interface PasswordResetResponse {
  success: boolean
  password?: string // Only returned when sendEmail is false or generation is used
  error?: string
}

export interface UpdateSuperAdminRequest {
  firstName: string
  lastName: string
  email: string
  phoneNumber?: string
}

export interface UpdateSuperAdminResponse {
  success: boolean
  admin?: SuperAdminListItem
  error?: string
}

export class SuperAdminManagementService {
  private prisma: typeof defaultPrisma

  constructor(prisma?: typeof defaultPrisma) {
    this.prisma = prisma || defaultPrisma
  }

  /**
   * Create a new super administrator account
   * 
   * @param request - Super admin creation request
   * @returns Creation response with admin details and password if applicable
   */
  async createSuperAdmin(request: CreateSuperAdminRequest): Promise<CreateSuperAdminResponse> {
    try {
      // Validate input
      if (!request.email || !request.firstName || !request.lastName || !request.createdBy) {
        return {
          success: false,
          error: 'Email, first name, last name, and creator ID are required'
        }
      }

      // Check if email already exists
      const existingAdmin = await this.prisma.superAdmin.findUnique({
        where: { email: request.email }
      })

      if (existingAdmin) {
        return {
          success: false,
          error: 'An administrator with this email already exists'
        }
      }

      // Validate creator exists
      const creator = await this.prisma.superAdmin.findUnique({
        where: { id: request.createdBy }
      })

      if (!creator) {
        return {
          success: false,
          error: 'Creator administrator not found'
        }
      }

      // Generate or validate password
      let password: string
      let hashedPassword: string

      if (request.passwordOption === 'generate') {
        password = PasswordManagementService.generateSuperAdminPassword()
        hashedPassword = await PasswordManagementService.hashPassword(password)
      } else if (request.passwordOption === 'custom' && request.customPassword) {
        // Validate custom password
        const validation = PasswordManagementService.validateSuperAdminPassword(request.customPassword)
        if (!validation.isValid) {
          return {
            success: false,
            error: `Password validation failed: ${validation.feedback.join(', ')}`
          }
        }
        password = request.customPassword
        hashedPassword = await PasswordManagementService.hashPassword(password)
      } else {
        return {
          success: false,
          error: 'Invalid password option or missing custom password'
        }
      }

      // Create the super admin
      const newAdmin = await this.prisma.superAdmin.create({
        data: {
          email: request.email,
          firstName: request.firstName,
          lastName: request.lastName,
          phone: request.phone,
          // password removed - using AuthIdentity
          isActive: true
        }
      })

      // Sync with AuthIdentity
      await this.prisma.authIdentity.create({
        data: {
          email: newAdmin.email,
          userId: newAdmin.id,
          role: 'super_admin',
          portal: 'super_admin',
          tenantId: null,
          passwordHash: hashedPassword,
          isActive: true,
          isEmailVerified: true
        }
      })

      // Log the creation
      await AuditService.logSuperAdminAction(
        request.createdBy,
        'create_super_admin',
        'SuperAdmin',
        newAdmin.id,
        {
          afterState: {
            email: newAdmin.email,
            firstName: newAdmin.firstName,
            lastName: newAdmin.lastName,
            phone: newAdmin.phone,
            isActive: newAdmin.isActive
          }
        }
      )

      // Send welcome email
      const loginUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'http://localhost:3000'
      const loginLink = `${loginUrl}/login`

      await sendSuperAdminWelcomeEmail(
        {
          firstName: newAdmin.firstName,
          email: newAdmin.email
        },
        {
          password: password,
          loginUrl: loginLink
        }
      )

      return {
        success: true,
        admin: {
          id: newAdmin.id,
          email: newAdmin.email,
          firstName: newAdmin.firstName,
          lastName: newAdmin.lastName,
          phone: newAdmin.phone || undefined,
          isActive: newAdmin.isActive,
          createdAt: newAdmin.createdAt
        },
        password: password // Return password for secure sharing
      }

    } catch (error) {
      console.error('Error creating super admin:', error)
      return {
        success: false,
        error: 'Failed to create super administrator'
      }
    }
  }

  /**
   * List all super administrators with their details
   * 
   * @returns Array of super administrator details
   */
  async listSuperAdmins(): Promise<SuperAdminListItem[]> {
    try {
      const admins = await this.prisma.superAdmin.findMany({
        orderBy: {
          createdAt: 'desc'
        }
      })

      return admins.map(admin => ({
        id: admin.id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        phone: admin.phone || undefined,
        isActive: admin.isActive,
        lastLoginAt: (admin as any).lastLoginAt || undefined,
        passwordChangedAt: (admin as any).passwordChangedAt || undefined,
        createdAt: admin.createdAt,
        createdBy: (admin as any).createdBy || undefined,
        createdByName: undefined // Will be populated separately if needed
      }))

    } catch (error) {
      console.error('Error listing super admins:', error)
      throw new Error('Failed to retrieve super administrators')
    }
  }

  /**
   * Update super administrator account status (activate/deactivate)
   * 
   * @param adminId - ID of the admin to update
   * @param isActive - New active status
   * @param updatedBy - ID of the admin making the change
   * @returns Success status
   */
  async updateSuperAdminStatus(
    adminId: string,
    isActive: boolean,
    updatedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Prevent self-deactivation
      if (adminId === updatedBy && !isActive) {
        return {
          success: false,
          error: 'You cannot deactivate your own account'
        }
      }

      // Get current state for audit
      const currentAdmin = await this.prisma.superAdmin.findUnique({
        where: { id: adminId }
      })

      if (!currentAdmin) {
        return {
          success: false,
          error: 'Super administrator not found'
        }
      }

      // Update the status
      const updatedAdmin = await this.prisma.superAdmin.update({
        where: { id: adminId },
        data: {
          isActive
        }
      })

      // Sync with AuthIdentity (Self-Healing)
      const existingIdentity = await this.prisma.authIdentity.findUnique({
        where: { email: currentAdmin.email }
      })

      if (existingIdentity) {
        await this.prisma.authIdentity.update({
          where: { email: currentAdmin.email },
          data: { isActive }
        })
      } else {
        // Create missing identity
        // Note: We cannot recover the old password hash as it was removed from SuperAdmin table.
        // We set a random password so the account exists, but user must reset password to login.
        const randomPwd = await PasswordManagementService.hashPassword(PasswordManagementService.generateSuperAdminPassword())

        await this.prisma.authIdentity.create({
          data: {
            email: currentAdmin.email,
            userId: currentAdmin.id,
            role: 'super_admin',
            portal: 'super_admin',
            tenantId: null,
            passwordHash: randomPwd,
            isActive: isActive,
            isEmailVerified: true
          }
        })
      }

      // Log the status change
      await AuditService.logSuperAdminAction(
        updatedBy,
        isActive ? 'activate_super_admin' : 'deactivate_super_admin',
        'SuperAdmin',
        adminId,
        {
          beforeState: {
            isActive: currentAdmin.isActive
          },
          afterState: {
            isActive: updatedAdmin.isActive
          }
        }
      )

      return { success: true }

    } catch (error) {
      console.error('Error updating super admin status:', error)
      return {
        success: false,
        error: 'Failed to update administrator status'
      }
    }
  }

  /**
   * Reset super administrator password
   * 
   * @param adminId - ID of the admin whose password to reset
   * @param options - Password reset options
   * @returns Reset response with new password if applicable
   */
  async resetSuperAdminPassword(
    adminId: string,
    options: PasswordResetOptions
  ): Promise<PasswordResetResponse> {
    try {
      // Prevent self-password reset (should use change password instead)
      if (adminId === options.resetById) {
        return {
          success: false,
          error: 'Use the password change feature to update your own password'
        }
      }

      // Verify target admin exists
      const targetAdmin = await this.prisma.superAdmin.findUnique({
        where: { id: adminId }
      })

      if (!targetAdmin) {
        return {
          success: false,
          error: 'Super administrator not found'
        }
      }

      // Verify resetting admin exists
      const resettingAdmin = await this.prisma.superAdmin.findUnique({
        where: { id: options.resetById }
      })

      if (!resettingAdmin) {
        return {
          success: false,
          error: 'Resetting administrator not found'
        }
      }

      // Generate or validate new password
      let newPassword: string
      let hashedPassword: string

      if (options.generatePassword) {
        newPassword = PasswordManagementService.generateSuperAdminPassword()
        hashedPassword = await PasswordManagementService.hashPassword(newPassword)
      } else if (options.customPassword) {
        // Validate custom password
        const validation = PasswordManagementService.validateSuperAdminPassword(options.customPassword)
        if (!validation.isValid) {
          return {
            success: false,
            error: `Password validation failed: ${validation.feedback.join(', ')}`
          }
        }
        newPassword = options.customPassword
        hashedPassword = await PasswordManagementService.hashPassword(newPassword)
      } else {
        return {
          success: false,
          error: 'Either generatePassword must be true or customPassword must be provided'
        }
      }

      // Update the password - only in AuthIdentity
      // await this.prisma.superAdmin.update(...) - REMOVED

      // Sync with AuthIdentity
      await this.prisma.authIdentity.update({
        where: { email: targetAdmin.email },
        data: { passwordHash: hashedPassword }
      })

      // Log the password reset
      await AuditService.logSuperAdminAction(
        options.resetById,
        'reset_super_admin_password',
        'SuperAdmin',
        adminId,
        {
          afterState: {
            passwordResetBy: options.resetById,
            passwordResetAt: new Date()
          }
        }
      )

      return {
        success: true,
        password: newPassword // Return password for secure sharing
      }

    } catch (error) {
      console.error('Error resetting super admin password:', error)
      return {
        success: false,
        error: 'Failed to reset administrator password'
      }
    }
  }

  /**
   * Get super administrator by ID
   * 
   * @param adminId - ID of the admin to retrieve
   * @returns Super admin details or null if not found
   */
  async getSuperAdminById(adminId: string): Promise<SuperAdminListItem | null> {
    try {
      const admin = await this.prisma.superAdmin.findUnique({
        where: { id: adminId }
      })

      if (!admin) {
        return null
      }

      return {
        id: admin.id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        phone: admin.phone || undefined,
        isActive: admin.isActive,
        lastLoginAt: (admin as any).lastLoginAt || undefined,
        passwordChangedAt: (admin as any).passwordChangedAt || undefined,
        createdAt: admin.createdAt,
        createdBy: (admin as any).createdBy || undefined,
        createdByName: undefined // Will be populated separately if needed
      }

    } catch (error) {
      console.error('Error getting super admin by ID:', error)
      return null
    }
  }

  /**
   * Update super administrator details
   * 
   * @param adminId - ID of the admin to update
   * @param request - Update request with new details
   * @param updatedBy - ID of the admin making the change
   * @returns Update response with updated admin details
   */
  async updateSuperAdmin(
    adminId: string,
    request: UpdateSuperAdminRequest,
    updatedBy: string
  ): Promise<UpdateSuperAdminResponse> {
    try {
      // Validate input
      if (!request.firstName || !request.lastName || !request.email) {
        return {
          success: false,
          error: 'First name, last name, and email are required'
        }
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(request.email)) {
        return {
          success: false,
          error: 'Invalid email format'
        }
      }

      // Validate phone number if provided
      if (request.phoneNumber) {
        // Remove common formatting characters for validation
        const cleanPhone = request.phoneNumber.replace(/[\s\-\(\)\.]/g, '')
        const phoneRegex = /^[\+]?[1-9][\d]{0,15}$/
        if (!phoneRegex.test(cleanPhone)) {
          return {
            success: false,
            error: 'Invalid phone number format'
          }
        }
      }

      // Get current admin for audit and validation
      const currentAdmin = await this.prisma.superAdmin.findUnique({
        where: { id: adminId }
      })

      if (!currentAdmin) {
        return {
          success: false,
          error: 'Super administrator not found'
        }
      }

      // Check if email is being changed and if it already exists
      if (request.email !== currentAdmin.email) {
        const existingAdmin = await this.prisma.superAdmin.findUnique({
          where: { email: request.email }
        })

        if (existingAdmin) {
          return {
            success: false,
            error: 'An administrator with this email already exists'
          }
        }
      }

      // Verify updating admin exists
      const updatingAdmin = await this.prisma.superAdmin.findUnique({
        where: { id: updatedBy }
      })

      if (!updatingAdmin) {
        return {
          success: false,
          error: 'Updating administrator not found'
        }
      }

      // Update the admin
      const updatedAdmin = await this.prisma.superAdmin.update({
        where: { id: adminId },
        data: {
          firstName: request.firstName,
          lastName: request.lastName,
          email: request.email,
          phone: request.phoneNumber || null
        }
      })

      // Sync with AuthIdentity
      // If email changed, we need to handle unique constraint or just update
      // Since AuthIdentity has @unique email, update should work if new email is free
      await this.prisma.authIdentity.update({
        where: { email: currentAdmin.email },
        data: {
          email: request.email,
          // phone: request.phoneNumber // Phone is optional in AuthIdentity
        }
      })

      // Log the update
      await AuditService.logSuperAdminAction(
        updatedBy,
        'update_super_admin',
        'SuperAdmin',
        adminId,
        {
          beforeState: {
            firstName: currentAdmin.firstName,
            lastName: currentAdmin.lastName,
            email: currentAdmin.email,
            phone: currentAdmin.phone
          },
          afterState: {
            firstName: updatedAdmin.firstName,
            lastName: updatedAdmin.lastName,
            email: updatedAdmin.email,
            phone: updatedAdmin.phone
          }
        }
      )

      return {
        success: true,
        admin: {
          id: updatedAdmin.id,
          email: updatedAdmin.email,
          firstName: updatedAdmin.firstName,
          lastName: updatedAdmin.lastName,
          phone: updatedAdmin.phone || undefined,
          isActive: updatedAdmin.isActive,
          lastLoginAt: (updatedAdmin as any).lastLoginAt || undefined,
          passwordChangedAt: (updatedAdmin as any).passwordChangedAt || undefined,
          createdAt: updatedAdmin.createdAt,
          createdBy: (updatedAdmin as any).createdBy || undefined,
          createdByName: undefined
        }
      }

    } catch (error) {
      console.error('Error updating super admin:', error)
      return {
        success: false,
        error: 'Failed to update super administrator'
      }
    }
  }

  /**
   * Change current user's password
   * 
   * @param adminId - ID of the admin changing their password
   * @param currentPassword - Current password for verification
   * @param newPassword - New password
   * @returns Success status
   */
  async changePassword(
    adminId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Get current admin
      const admin = await this.prisma.superAdmin.findUnique({
        where: { id: adminId }
      })

      if (!admin) {
        return {
          success: false,
          error: 'Administrator not found'
        }
      }

      // Get AuthIdentity for password verification
      const identity = await this.prisma.authIdentity.findUnique({
        where: { email: admin.email }
      })

      if (!identity || !identity.passwordHash) {
        return {
          success: false,
          error: 'Identity record not found or invalid'
        }
      }

      // Verify current password
      const isCurrentPasswordValid = await PasswordManagementService.verifyPassword(
        currentPassword,
        identity.passwordHash
      )

      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: 'Current password is incorrect'
        }
      }

      // Validate new password
      const validation = PasswordManagementService.validateSuperAdminPassword(newPassword)
      if (!validation.isValid) {
        return {
          success: false,
          error: `New password validation failed: ${validation.feedback.join(', ')}`
        }
      }

      // Hash new password
      const hashedPassword = await PasswordManagementService.hashPassword(newPassword)

      // Update password - only in AuthIdentity
      // await this.prisma.superAdmin.update(...) - REMOVED

      // Sync with AuthIdentity
      await this.prisma.authIdentity.update({
        where: { email: admin.email },
        data: { passwordHash: hashedPassword }
      })

      // Log the password change
      await AuditService.logSuperAdminAction(
        adminId,
        'change_password',
        'SuperAdmin',
        adminId,
        {
          afterState: {
            passwordChangedAt: new Date()
          }
        }
      )

      return { success: true }

    } catch (error) {
      console.error('Error changing password:', error)
      return {
        success: false,
        error: 'Failed to change password'
      }
    }
  }
  /**
   * Delete a super administrator
   * 
   * @param adminId - ID of the admin to delete
   * @param deletedBy - ID of the admin performing the deletion
   * @returns Success status
   */
  async deleteSuperAdmin(
    adminId: string,
    deletedBy: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Prevent self-deletion
      if (adminId === deletedBy) {
        return {
          success: false,
          error: 'You cannot delete your own account'
        }
      }

      // Get admin details before deletion (for logging/identity)
      const admin = await this.prisma.superAdmin.findUnique({
        where: { id: adminId }
      })

      if (!admin) {
        return {
          success: false,
          error: 'Super administrator not found'
        }
      }

      // Delete from AuthIdentity first (prevent login)
      try {
        await this.prisma.authIdentity.delete({
          where: { email: admin.email }
        })
      } catch (e) {
        // Ignore if identity missing (clean up is the goal)
        console.warn('AuthIdentity not found during deletion, skipping.', e)
      }

      // Delete from SuperAdmin
      await this.prisma.superAdmin.delete({
        where: { id: adminId }
      })

      // Log the deletion
      await AuditService.logSuperAdminAction(
        deletedBy,
        'delete_super_admin',
        'SuperAdmin',
        adminId,
        {
          beforeState: {
            email: admin.email,
            firstName: admin.firstName,
            lastName: admin.lastName
          }
        }
      )

      return { success: true }

    } catch (error) {
      console.error('Error deleting super admin:', error)
      return {
        success: false,
        error: 'Failed to delete super administrator'
      }
    }
  }
}