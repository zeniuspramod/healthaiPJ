/**
 * OPD Management Module — Main Barrel Export
 * Location: apps/hospital/services/opd/index.ts
 *
 * Central re-export for all OPD domain contracts (Zod schemas, types,
 * validators) and errors (error classes, type guards, factory functions).
 *
 * Uses **namespace re-exports** to avoid naming collisions between domains.
 * Multiple domains export identically-named helpers (e.g. `appointmentNotFoundError`,
 * `consultationNotFoundError`, `DEFAULT_PAGE_SIZE`) — namespaces keep each
 * domain's exports scoped and unambiguous.
 *
 * **CLIENT-SAFE ONLY** — This barrel must never export repositories or
 * services because they contain server-only database access code via
 * Prisma. Each domain's barrel already curates client-safe exports.
 * The analytics domain is re-exported directly from its contract file
 * because its barrel also exports server-only code.
 *
 * @example
 * ```typescript
 * // ✅ Client-safe imports via namespaced barrel
 * import { OpdQueue, OpdVitals, OpdConsultation } from '@/services/opd'
 *
 * const parsed = OpdQueue.queryQueueSchema.parse(params)
 * if (OpdVitals.isOpdVitalsError(err)) { ... }
 * const schema = OpdConsultation.updateConsultationSchema
 *
 * // ✅ Server-only imports directly in API routes
 * import { QueueService } from '@/services/opd/queue/queue.service'
 * import { VitalsRepository } from '@/services/opd/vitals/vitals.repository'
 * import { AnalyticsService } from '@/services/opd/analytics/analytics.service'
 * ```
 *
 * @module OpdManagement
 */

// =============================================================================
// Queue Management — tokens, status transitions, priority ordering, walk-ins
// =============================================================================
export * as OpdQueue from "./queue";

// =============================================================================
// Vitals Recording — vital signs schemas, triage errors
// =============================================================================
export * as OpdVitals from "./vitals";

// =============================================================================
// Consultation — SOAP notes, diagnosis, finalization schemas
// =============================================================================
export * as OpdConsultation from "./consultation";

// =============================================================================
// Prescription — medication schemas, interaction types, drug schedules
// =============================================================================
export * as OpdPrescription from "./prescription";

// =============================================================================
// Scheduling — roster configuration, slot availability, booking schemas
// =============================================================================
export * as OpdScheduling from "./scheduling";

// =============================================================================
// Investigation Orders — lab/imaging order schemas, duplicate detection
// =============================================================================
export * as OpdOrders from "./orders";

// =============================================================================
// Follow-Up — follow-up scheduling schemas, tracking types
// =============================================================================
export * as OpdFollowUp from "./followup";

// =============================================================================
// Referral — inter-department and external referral schemas
// =============================================================================
export * as OpdReferral from "./referral";

// =============================================================================
// Analytics — query schemas and response types only (no service/repository)
//
// NOTE: The analytics barrel (./analytics/index.ts) also exports
// AnalyticsService and AnalyticsRepository which are server-only.
// We re-export directly from the contract file to keep this barrel
// client-safe. API routes should import the service directly:
//   import { AnalyticsService } from '@/services/opd/analytics/analytics.service'
// =============================================================================
export * as OpdAnalytics from "./analytics/analytics.contract";
