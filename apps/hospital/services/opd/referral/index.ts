/**
 * Referral Domain Barrel Export
 * Location: apps/hospital/services/opd/referral/index.ts
 *
 * Exports client-safe types, schemas, and error utilities only.
 * DO NOT export Repository or Service — those contain server-only
 * database access code and must be imported directly in API routes.
 *
 * @module ReferralBarrel
 */

export * from "./referral.contract";
export * from "./referral.errors";
