/**
 * OPD Queue Domain Exports
 * Location: apps/hospital/services/opd/queue/index.ts
 *
 * NOTE: Only export client-safe code (contracts, errors, types).
 * Repository and Service must be imported directly in API routes
 * to avoid bundling server-side code in client components.
 */

// Contract (client-safe)
export * from "./queue.contract";
export * from "./walkin.contract";

// Errors (client-safe)
export * from "./queue.errors";

// DO NOT export Repository or Service here!
// Import them directly in API routes:
// import { QueueService } from '@/services/opd/queue/queue.service'
// import { QueueRepository } from '@/services/opd/queue/queue.repository'
