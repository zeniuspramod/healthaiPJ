/**
 * Document Domain Exports
 * Location: apps/hospital/services/documents/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./document.contract";

// Errors (client-safe)
export * from "./document.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { DocumentService } from '@/services/documents/document.service'
// import { DocumentRepository } from '@/services/documents/document.repository'
