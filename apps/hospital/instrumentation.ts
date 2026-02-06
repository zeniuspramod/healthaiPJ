/**
 * Next.js Instrumentation Hook
 * Location: apps/hospital/instrumentation.ts
 *
 * This file runs once when the Next.js server starts.
 * Used to register database disconnect handlers for graceful shutdown.
 *
 * @see https://nextjs.org/docs/app/building-your-application/optimizing/instrumentation
 */

export async function register() {
  // Only run on server-side
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { registerHospitalDisconnectHandlers } =
      await import("@healthai/database");

    // Register process termination handlers for hospital database clients
    registerHospitalDisconnectHandlers();

    console.log("[Hospital App] Database disconnect handlers registered");
  }
}
