/**
 * Administrator Operation Logger
 *
 * Structured logging for administrator operations
 */

import type { LogContext, Timer } from "./administrator-types";

export class AdministratorOperationLogger {
  /**
   * Log operation step
   */
  static logStep(step: string, context: LogContext): void {
    console.log(
      `[ADMIN SERVICE] [${new Date().toISOString()}] [INFO] Step: ${step}`,
    );
    console.log("Context:", JSON.stringify(context, null, 2));
  }

  /**
   * Log error
   */
  static logError(step: string, error: Error, context: LogContext): void {
    console.error(
      `[ADMIN SERVICE] [${new Date().toISOString()}] [ERROR] Step: ${step}`,
    );
    console.error("Error:", error.message);
    console.error(
      "Context:",
      JSON.stringify(
        {
          ...context,
          errorMessage: error.message,
          errorStack: error.stack,
        },
        null,
        2,
      ),
    );
  }

  /**
   * Log success
   */
  static logSuccess(
    operation: string,
    context: LogContext,
    duration?: number,
  ): void {
    console.log(
      `[ADMIN SERVICE] [${new Date().toISOString()}] [SUCCESS] Operation: ${operation}`,
    );
    if (duration) {
      console.log(`Duration: ${duration}ms`);
    }
    console.log("Context:", JSON.stringify(context, null, 2));
  }

  /**
   * Create timer for measuring operation duration
   */
  static createTimer(): Timer {
    const startTime = Date.now();
    return {
      start: () => {
        /* already started */
      },
      stop: () => Date.now() - startTime,
      duration: () => Date.now() - startTime,
    };
  }
}
