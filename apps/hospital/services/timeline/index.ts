/**
 * Timeline Domain Exports
 * Location: apps/hospital/services/timeline/index.ts
 *
 * NOTE: Only export client-safe code (contracts, types).
 * Repository and Service must be imported directly in API routes.
 */

// Contract (client-safe)
export * from "./timeline.contract";

// Error type guard (client-safe)
export { isTimelineError } from "./timeline.service";

// DO NOT export Repository or Service here!
// import { TimelineService } from '@/services/timeline/timeline.service'
