/**
 * Connection Health Check API Route
 *
 * Returns database connection pool health metrics including:
 * - Active and idle connection counts
 * - Pool utilization percentage
 * - Potential connection leaks
 * - Health status (healthy/warning/critical)
 *
 * This endpoint is used for monitoring and alerting on connection pool health.
 */

import { NextRequest, NextResponse } from "next/server";
import { ConnectionMonitor } from "@healthai/services";

/**
 * GET /api/health/connections
 *
 * Description: Returns database connection pool health metrics and status
 *
 * Authentication: Not required (health check endpoint)
 * Authorization: Public (for monitoring systems)
 *
 * Response:
 * - 200: Connection health metrics with status
 *   - status: 'healthy' | 'warning' | 'critical'
 *   - metrics: Connection pool metrics
 *   - warnings: Array of warning messages
 *   - timestamp: ISO timestamp
 * - 500: Failed to retrieve connection health
 *
 * Example Response:
 * ```json
 * {
 *   "status": "healthy",
 *   "metrics": {
 *     "activeConnections": 2,
 *     "idleConnections": 8,
 *     "totalConnections": 10,
 *     "utilizationPercentage": 20,
 *     "averageAcquisitionTime": 15,
 *     "longestHeldConnection": 250,
 *     "potentialLeaks": []
 *   },
 *   "warnings": [],
 *   "timestamp": "2024-01-26T10:30:00.000Z"
 * }
 * ```
 */
async function getConnectionHealthHandler(
  req: NextRequest,
): Promise<NextResponse> {
  try {
    // Get connection monitor instance
    const monitor = ConnectionMonitor.getInstance();

    // Get health status with metrics
    const health = monitor.getHealthStatus();

    // Return health status
    return NextResponse.json(health, {
      status: 200,
      headers: {
        // No caching for health checks - always get fresh data
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (error) {
    console.error("[API] Error retrieving connection health:", error);

    // Return error response
    return NextResponse.json(
      { error: "Failed to retrieve connection health" },
      { status: 500 },
    );
  }
}

// Export the GET handler
export const GET = getConnectionHealthHandler;
