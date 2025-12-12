import prisma from '@/lib/db'
import bcrypt from 'bcryptjs'
import { sendTenantAdminWelcomeEmail } from './tenant-notification-service'

export interface CreateTenantAdminData {
    tenantId: string
    email: string
    firstName: string
    lastName: string
    phone?: string
}

export class UserProvisioningService {
    /**
     * Generate a secure temporary password
     */
    static generateTemporaryPassword(): string {
        const length = 12
        const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
        let password = ''

        // Ensure at least one of each type
        password += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[Math.floor(Math.random() * 26)]
        password += 'abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 26)]
        password += '0123456789'[Math.floor(Math.random() * 10)]
        password += '!@#$%^&*'[Math.floor(Math.random() * 8)]

        // Fill the rest randomly
        for (let i = password.length; i < length; i++) {
            password += charset[Math.floor(Math.random() * charset.length)]
        }

        // Shuffle the password
        return password
            .split('')
            .sort(() => Math.random() - 0.5)
            .join('')
    }

    /**
     * Create a tenant administrator account
     */
    static async createTenantAdmin(data: CreateTenantAdminData) {
        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
        if (!data.email || !emailRegex.test(data.email)) {
            console.error('Email validation failed:', { email: data.email })
            throw new Error(`Invalid email format: ${data.email}`)
        }

        // Check if email already exists
        const existingUser = await prisma.user.findUnique({
            where: { email: data.email },
        })

        if (existingUser) {
            throw new Error('A user with this email already exists')
        }

        // Check tenant exists and has available user seats
        const tenant = await prisma.tenant.findUnique({
            where: { id: data.tenantId },
            include: {
                _count: {
                    select: {
                        users: { where: { isActive: true } },
                    },
                },
            },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        if (tenant._count.users >= tenant.maxUsers) {
            throw new Error('Tenant has reached maximum user limit')
        }

        // Generate temporary password
        const temporaryPassword = this.generateTemporaryPassword()
        const hashedPassword = await bcrypt.hash(temporaryPassword, 10)

        // Create user
        const user = await prisma.user.create({
            data: {
                tenantId: data.tenantId,
                email: data.email,
                password: hashedPassword,
                firstName: data.firstName,
                lastName: data.lastName,
                role: 'admin',
                phone: data.phone || '',
                isActive: true,
            },
        })

        // Update tenant user count
        await prisma.tenant.update({
            where: { id: data.tenantId },
            data: {
                currentUserCount: tenant._count.users + 1,
            },
        })

        return {
            user,
            temporaryPassword,
        }
    }

    /**
     * Send welcome email with credentials
     * Integrated with tenant notification service
     */
    static async sendWelcomeEmail(
        tenantId: string,
        email: string,
        credentials: { email: string; password: string; tenantName: string }
    ) {
        const loginUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000'
        
        return await sendTenantAdminWelcomeEmail(tenantId, email, {
            email: credentials.email,
            password: credentials.password,
            tenantName: credentials.tenantName,
            loginUrl: `${loginUrl}/login`,
        })
    }

    /**
     * Reset tenant admin password
     */
    static async resetTenantAdminPassword(userId: string) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                tenant: true,
            },
        })

        if (!user) {
            throw new Error('User not found')
        }

        if (user.role !== 'admin') {
            throw new Error('User is not a tenant admin')
        }

        // Generate new temporary password
        const temporaryPassword = this.generateTemporaryPassword()
        const hashedPassword = await bcrypt.hash(temporaryPassword, 10)

        // Update password
        await prisma.user.update({
            where: { id: userId },
            data: {
                password: hashedPassword,
            },
        })

        // Send email with new password
        await this.sendWelcomeEmail(user.tenantId, user.email, {
            email: user.email,
            password: temporaryPassword,
            tenantName: user.tenant.name,
        })

        return {
            success: true,
            temporaryPassword,
        }
    }

    /**
     * Deactivate tenant admin account
     */
    static async deactivateTenantAdmin(userId: string) {
        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                tenant: true,
            },
        })

        if (!user) {
            throw new Error('User not found')
        }

        // Deactivate user
        await prisma.user.update({
            where: { id: userId },
            data: {
                isActive: false,
            },
        })

        // Update tenant user count
        const activeUserCount = await prisma.user.count({
            where: {
                tenantId: user.tenantId,
                isActive: true,
            },
        })

        await prisma.tenant.update({
            where: { id: user.tenantId },
            data: {
                currentUserCount: activeUserCount,
            },
        })

        return {
            success: true,
            message: 'User deactivated successfully',
        }
    }

    /**
     * Check if tenant has available user seats
     */
    static async checkAvailableSeats(tenantId: string): Promise<{ available: number; used: number; total: number }> {
        const tenant = await prisma.tenant.findUnique({
            where: { id: tenantId },
            include: {
                _count: {
                    select: {
                        users: { where: { isActive: true } },
                    },
                },
            },
        })

        if (!tenant) {
            throw new Error('Tenant not found')
        }

        return {
            used: tenant._count.users,
            total: tenant.maxUsers,
            available: tenant.maxUsers - tenant._count.users,
        }
    }
}
