/**
 * User Validation Service
 * Ensures User model compliance with authentication architecture requirements
 */

export class UserValidationService {
    /**
     * Validates that User data does not contain password fields
     * This enforces the authentication architecture requirement that passwords
     * should only be stored in AuthIdentity table
     */
    static validateUserData(userData: any): void {
        if (userData.password !== undefined && userData.password !== null) {
            throw new Error(
                'DEPRECATED: Password field cannot be set in User table. ' +
                'Use AuthIdentityService for password management. ' +
                'All authentication is handled via AuthIdentity table in super admin database.'
            )
        }
    }

    /**
     * Sanitizes User data by removing password field
     * Use this to clean data before User table operations
     */
    static sanitizeUserData<T extends Record<string, any>>(userData: T): Omit<T, 'password'> {
        const { password, ...sanitizedData } = userData
        
        if (password !== undefined) {
            console.warn(
                '[UserValidation] Password field removed from User data. ' +
                'Use AuthIdentityService for password operations.'
            )
        }
        
        return sanitizedData
    }

    /**
     * Validates that User creation data follows authentication architecture
     */
    static validateUserCreation(userData: any): void {
        this.validateUserData(userData)
        
        // Ensure required fields are present
        const requiredFields = ['email', 'firstName', 'lastName', 'role', 'tenantId']
        for (const field of requiredFields) {
            if (!userData[field]) {
                throw new Error(`Required field '${field}' is missing from User data`)
            }
        }
    }

    /**
     * Validates that User update data follows authentication architecture
     */
    static validateUserUpdate(userData: any): void {
        this.validateUserData(userData)
        
        // Ensure at least one field is being updated
        const { password, ...validFields } = userData
        if (Object.keys(validFields).length === 0) {
            throw new Error('No valid fields provided for User update')
        }
    }
}