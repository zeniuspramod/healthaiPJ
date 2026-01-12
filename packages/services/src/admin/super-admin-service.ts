import { managementDb } from '@healthai/database'

/**
 * Super Admin Service
 * 
 * Handles super admin account operations
 * 
 * Follows ADR-001: Service Layer Pattern
 */
export class SuperAdminService {
    /**
     * Activate a super admin account
     * 
     * Called during account activation flow when a super admin
     * sets their password for the first time
     * 
     * @param email - Super admin email address
     */
    static async activateSuperAdmin(email: string) {
        return managementDb.superAdmin.update({
            where: { email },
            data: { isActive: true }
        })
    }
}
