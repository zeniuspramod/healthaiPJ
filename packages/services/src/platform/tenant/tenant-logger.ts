/**
 * Tenant Operation Logger
 *
 * Provides structured logging for tenant operations
 */

import type { LogContext, Timer } from "./tenant-types";
import { AuditService } from "../audit-service";

/**
 * TenantOperationLogger
 *
 * Purpose: Provide consistent structured logging across tenant operations
 *
 * Features:
 * - Consistent log format
 * - Automatic timestamps
 * - Duration tracking
 * - Audit system integration
 */
export class TenantOperationLogger {
  /**
   * Log a step in the operation
   *
   * @param step - Step name
   * @param context - Log context
   */
  static logStep(step: string, context: LogContext): void {
    const timestamp = new Date().toISOString();
    console.log(
      `[TENANT SERVICE] [${timestamp}] [INFO] Step: ${step}`,
      context,
    );
  }

  /**
   * Log an error
   *
   * @param step - Step where error occurred
   * @param error - Error object
   * @param context - Log context
   */
  static logError(step: string, error: Error, context: LogContext): void {
    const timestamp = new Date().toISOString();
    const errorMessage = error.message;
    const errorStack = error.stack;

    console.error(`[TENANT SERVICE] [${timestamp}] [ERROR] Step: ${step}`, {
      ...context,
      errorMessage,
      errorStack,
      timestamp,
    });

    // Log to audit system (non-blocking)
    AuditService.logAction(
      "system",
      `${step}_failed`,
      "tenant",
      context.tenantId || "unknown",
      {
        severity: "critical",
        afterState: {
          ...context,
          errorMessage,
          errorStack,
          timestamp,
        },
      },
    ).catch((auditError) => {
      console.error(
        `[TENANT SERVICE] [${timestamp}] [WARNING] Failed to log error to audit system:`,
        auditError,
      );
    });
  }

  /**
   * Log a successful operation
   *
   * @param operation - Operation name
   * @param context - Log context
   * @param duration - Duration in milliseconds
   */
  static logSuccess(
    operation: string,
    context: LogContext,
    duration: number,
  ): void {
    const timestamp = new Date().toISOString();
    console.log(
      `[TENANT SERVICE] [${timestamp}] [SUCCESS] Operation: ${operation}`,
      {
        ...context,
        duration: `${duration}ms`,
        timestamp,
      },
    );
  }

  /**
   * Create a timer for duration tracking
   *
   * @returns Timer object
   */
  static createTimer(): Timer {
    let startTime: number | null = null;
    let endTime: number | null = null;

    return {
      start() {
        startTime = Date.now();
      },
      stop() {
        endTime = Date.now();
        return this.duration();
      },
      duration() {
        if (startTime === null) {
          return 0;
        }
        const end = endTime || Date.now();
        return end - startTime;
      },
    };
  }

  /**
   * Log a warning
   *
   * @param step - Step name
   * @param message - Warning message
   * @param context - Log context
   */
  static logWarning(step: string, message: string, context: LogContext): void {
    const timestamp = new Date().toISOString();
    console.warn(`[TENANT SERVICE] [${timestamp}] [WARNING] Step: ${step}`, {
      ...context,
      message,
      timestamp,
    });
  }

  /**
   * Log operation summary
   *
   * @param operation - Operation name
   * @param context - Log context
   * @param duration - Total duration
   */
  static logSummary(
    operation: string,
    context: LogContext,
    duration: number,
  ): void {
    const timestamp = new Date().toISOString();
    console.log(
      `[TENANT SERVICE] [${timestamp}] [INFO] ========================================`,
    );
    console.log(
      `[TENANT SERVICE] [${timestamp}] [INFO] ${operation} completed successfully`,
    );
    console.log(
      `[TENANT SERVICE] [${timestamp}] [INFO] ========================================`,
    );
    console.log(`[TENANT SERVICE] [${timestamp}] [INFO] Details:`, {
      ...context,
      totalDuration: `${duration}ms (${(duration / 1000).toFixed(2)}s)`,
      timestamp,
    });
    console.log(
      `[TENANT SERVICE] [${timestamp}] [INFO] ========================================`,
    );
  }
}
