/**
 * User Preferences Module Exports
 * 
 * NOTE: Only export client-safe code (contracts, errors, types)
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components
 */

// Contract (client-safe)
export * from './user-preferences.contract'

// Errors (client-safe)
export * from './user-preferences.errors'

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { UserPreferencesService } from '@/services/user-preferences/user-preferences.service'
// import { UserPreferencesRepository } from '@/services/user-preferences/user-preferences.repository'
