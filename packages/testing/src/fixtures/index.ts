/**
 * Test Fixtures
 * 
 * Pre-defined test data for common entities.
 */

/**
 * Create a test tenant
 */
export function createTestTenant(overrides?: Partial<{
    id: string
    name: string
    subdomain: string
    organizationType: string
    status: string
}>) {
    return {
        id: overrides?.id || 'test-tenant-id',
        name: overrides?.name || 'Test Diagnostic Center',
        subdomain: overrides?.subdomain || 'test-diagnostic',
        organizationType: overrides?.organizationType || 'DIAGNOSTIC_CENTER',
        status: overrides?.status || 'active',
        createdAt: new Date(),
        updatedAt: new Date(),
    }
}

/**
 * Create a test auth identity
 */
export function createTestAuthIdentity(overrides?: Partial<{
    id: string
    email: string
    tenantId: string
    role: string
    portal: string
}>) {
    return {
        id: overrides?.id || 'test-auth-id',
        email: overrides?.email || 'test@example.com',
        passwordHash: '$2a$10$test.hash',
        tenantId: overrides?.tenantId || 'test-tenant-id',
        role: overrides?.role || 'admin',
        portal: overrides?.portal || 'diagnostic-center',
        mfaEnabled: false,
        mfaSecret: null,
        createdAt: new Date(),
        updatedAt: new Date(),
    }
}

/**
 * Create a test lab order
 */
export function createTestLabOrder(overrides?: Partial<{
    id: string
    patientName: string
    status: string
    tenantId: string
}>) {
    return {
        id: overrides?.id || 'test-order-id',
        patientName: overrides?.patientName || 'John Doe',
        patientAge: 30,
        patientGender: 'MALE',
        status: overrides?.status || 'pending',
        tenantId: overrides?.tenantId || 'test-tenant-id',
        createdAt: new Date(),
        updatedAt: new Date(),
    }
}

/**
 * Create a test patient
 */
export function createTestPatient(overrides?: Partial<{
    id: string
    firstName: string
    lastName: string
    email: string
    tenantId: string
}>) {
    return {
        id: overrides?.id || 'test-patient-id',
        firstName: overrides?.firstName || 'John',
        lastName: overrides?.lastName || 'Doe',
        email: overrides?.email || 'patient@example.com',
        phone: '+1234567890',
        dateOfBirth: new Date('1990-01-01'),
        gender: 'MALE',
        tenantId: overrides?.tenantId || 'test-tenant-id',
        createdAt: new Date(),
        updatedAt: new Date(),
    }
}

/**
 * Create a test user (diagnostic center staff)
 */
export function createTestUser(overrides?: Partial<{
    id: string
    firstName: string
    lastName: string
    email: string
    staffType: string
    tenantId: string
}>) {
    return {
        id: overrides?.id || 'test-user-id',
        firstName: overrides?.firstName || 'Jane',
        lastName: overrides?.lastName || 'Smith',
        email: overrides?.email || 'staff@example.com',
        phone: '+1234567890',
        staffType: overrides?.staffType || 'TECHNICIAN',
        tenantId: overrides?.tenantId || 'test-tenant-id',
        createdAt: new Date(),
        updatedAt: new Date(),
    }
}
