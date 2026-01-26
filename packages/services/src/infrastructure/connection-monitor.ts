/**
 * Connection Monitor Service
 *
 * Tracks database connection pool metrics, detects leaks, and provides health status.
 *
 * Features:
 * - Tracks connection acquisition and release events
 * - Calculates real-time connection pool metrics
 * - Detects potential connection leaks (connections held >60s)
 * - Provides health status assessment (healthy/warning/critical)
 * - Logs connection lifecycle events
 *
 * @module ConnectionMonitor
 */

/**
 * Information about an active connection
 */
interface ConnectionInfo {
  id: string;
  acquiredAt: Date;
  context: string;
  tenantId?: string;
  stackTrace?: string; // Optional stack trace for debugging
}

/**
 * Connection lifecycle event
 */
interface ConnectionEvent {
  type: "acquire" | "release";
  connectionId: string;
  timestamp: Date;
  context: string;
  duration?: number; // Duration in ms (for release events)
}

/**
 * Utilization alert tracking
 */
interface UtilizationAlert {
  threshold: number;
  exceededAt: Date | null;
  duration: number; // ms above threshold
  alertCount: number;
}

/**
 * Connection pool metrics
 */
export interface ConnectionMetrics {
  activeConnections: number;
  idleConnections: number;
  totalConnections: number;
  utilizationPercentage: number;
  averageAcquisitionTime: number;
  longestHeldConnection: number;
  potentialLeaks: string[];
}

/**
 * Connection health check response
 */
export interface ConnectionHealthCheck {
  status: "healthy" | "warning" | "critical";
  metrics: ConnectionMetrics;
  warnings: string[];
  timestamp: string;
}

/**
 * Connection Monitor - Singleton service for tracking database connection health
 *
 * This service monitors the Prisma connection pool and provides:
 * - Real-time metrics on connection usage
 * - Leak detection for connections held too long
 * - Health status assessment with warnings
 *
 * Usage:
 * ```typescript
 * const monitor = ConnectionMonitor.getInstance();
 * monitor.trackAcquisition('conn-123', 'getDiagnosticTenantContext(tenant-1)');
 * // ... use connection ...
 * monitor.trackRelease('conn-123');
 *
 * const health = monitor.getHealthStatus();
 * console.log(health.status); // 'healthy' | 'warning' | 'critical'
 * ```
 */
export class ConnectionMonitor {
  private static instance: ConnectionMonitor | null = null;

  // Connection tracking
  private activeConnections: Map<string, ConnectionInfo>;
  private connectionHistory: ConnectionEvent[];
  private readonly maxHistorySize: number = 1000;

  // Configuration
  private readonly maxConnections: number = 10;
  private readonly warningThreshold: number = 0.8; // 80%
  private readonly criticalThreshold: number = 0.95; // 95%
  private readonly leakDetectionTimeout: number = 60000; // 60 seconds

  // Alert tracking
  private warningAlert: UtilizationAlert = {
    threshold: 0.8,
    exceededAt: null,
    duration: 0,
    alertCount: 0,
  };
  private criticalAlert: UtilizationAlert = {
    threshold: 0.95,
    exceededAt: null,
    duration: 0,
    alertCount: 0,
  };
  private lastLeakScan: Date = new Date();
  private readonly leakScanInterval: number = 30000; // 30 seconds
  private lastAlertTime: Map<string, Date> = new Map();
  private readonly alertCooldown: number = 60000; // 1 minute

  /**
   * Private constructor for singleton pattern
   */
  private constructor() {
    this.activeConnections = new Map();
    this.connectionHistory = [];
    console.log("[CONNECTION MONITOR] Initialized");
  }

  /**
   * Get the singleton instance of ConnectionMonitor
   */
  public static getInstance(): ConnectionMonitor {
    if (!ConnectionMonitor.instance) {
      ConnectionMonitor.instance = new ConnectionMonitor();
    }
    return ConnectionMonitor.instance;
  }

  /**
   * Track a connection acquisition
   *
   * @param connectionId - Unique identifier for the connection
   * @param context - Context information (e.g., function name, tenant ID)
   * @param tenantId - Optional tenant ID for the connection
   * @param captureStack - Optional flag to capture stack trace (expensive, for debugging only)
   */
  public trackAcquisition(
    connectionId: string,
    context: string,
    tenantId?: string,
    captureStack: boolean = false,
  ): void {
    const now = new Date();

    // Capture stack trace if requested (expensive operation)
    let stackTrace: string | undefined;
    if (captureStack) {
      const stack = new Error().stack;
      stackTrace = stack?.split("\n").slice(2, 10).join("\n"); // First 8 frames
    }

    // Store active connection info
    this.activeConnections.set(connectionId, {
      id: connectionId,
      acquiredAt: now,
      context,
      tenantId,
      stackTrace,
    });

    // Record event in history
    this.addToHistory({
      type: "acquire",
      connectionId,
      timestamp: now,
      context,
    });

    // Log acquisition
    console.log(
      `[CONNECTION] Acquired: ${connectionId} for ${context}${tenantId ? ` (tenant: ${tenantId})` : ""}`,
    );

    // Scan for leaks periodically
    this.scanForLeaks();

    // Check utilization and update alert states
    this.checkUtilization();
    this.updateAlertStates();
  }

  /**
   * Track a connection release
   *
   * @param connectionId - Unique identifier for the connection
   */
  public trackRelease(connectionId: string): void {
    const connectionInfo = this.activeConnections.get(connectionId);

    if (!connectionInfo) {
      console.warn(
        `[CONNECTION] Attempted to release unknown connection: ${connectionId}`,
      );
      return;
    }

    const now = new Date();
    const duration = now.getTime() - connectionInfo.acquiredAt.getTime();

    // Remove from active connections
    this.activeConnections.delete(connectionId);

    // Record event in history
    this.addToHistory({
      type: "release",
      connectionId,
      timestamp: now,
      context: connectionInfo.context,
      duration,
    });

    // Log release
    console.log(`[CONNECTION] Released: ${connectionId} after ${duration}ms`);

    // Check for potential leak
    if (duration > this.leakDetectionTimeout) {
      console.error(
        `[CONNECTION] Potential leak detected: ${connectionId} held for ${duration}ms (threshold: ${this.leakDetectionTimeout}ms)`,
      );
    }
  }

  /**
   * Get current connection metrics
   */
  public getMetrics(): ConnectionMetrics {
    const activeCount = this.activeConnections.size;
    const idleCount = this.maxConnections - activeCount;
    const utilizationPercentage = (activeCount / this.maxConnections) * 100;

    // Calculate average acquisition time from recent history
    const recentReleases = this.connectionHistory
      .filter((event) => event.type === "release" && event.duration)
      .slice(-100); // Last 100 releases

    const averageAcquisitionTime =
      recentReleases.length > 0
        ? recentReleases.reduce(
            (sum, event) => sum + (event.duration || 0),
            0,
          ) / recentReleases.length
        : 0;

    // Find longest held connection
    let longestHeldConnection = 0;
    const now = Date.now();

    const activeConnectionsArray = Array.from(this.activeConnections.values());
    for (const conn of activeConnectionsArray) {
      const duration = now - conn.acquiredAt.getTime();
      if (duration > longestHeldConnection) {
        longestHeldConnection = duration;
      }
    }

    // Detect potential leaks
    const potentialLeaks = this.detectLeaks();

    return {
      activeConnections: activeCount,
      idleConnections: idleCount,
      totalConnections: this.maxConnections,
      utilizationPercentage: Math.round(utilizationPercentage * 100) / 100,
      averageAcquisitionTime: Math.round(averageAcquisitionTime),
      longestHeldConnection: Math.round(longestHeldConnection),
      potentialLeaks,
    };
  }

  /**
   * Get health status with metrics and warnings
   */
  public getHealthStatus(): ConnectionHealthCheck {
    const metrics = this.getMetrics();
    const warnings: string[] = [];
    let status: "healthy" | "warning" | "critical" = "healthy";

    // Assess health based on utilization
    if (metrics.utilizationPercentage >= this.criticalThreshold * 100) {
      status = "critical";
      warnings.push(
        `Connection pool utilization critical (${metrics.utilizationPercentage}% >= ${this.criticalThreshold * 100}%)`,
      );
    } else if (metrics.utilizationPercentage >= this.warningThreshold * 100) {
      status = "warning";
      warnings.push(
        `Connection pool utilization high (${metrics.utilizationPercentage}% >= ${this.warningThreshold * 100}%)`,
      );
    }

    // Check for long-held connections
    if (metrics.longestHeldConnection > this.leakDetectionTimeout) {
      if (status === "healthy") {
        status = "warning";
      }
      warnings.push(
        `Connection held for ${metrics.longestHeldConnection}ms - potential leak`,
      );
    }

    // Check for detected leaks
    if (metrics.potentialLeaks.length > 0) {
      if (status === "healthy") {
        status = "warning";
      }
      warnings.push(
        `${metrics.potentialLeaks.length} potential connection leak(s) detected`,
      );
    }

    return {
      status,
      metrics,
      warnings,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Detect potential connection leaks
   *
   * @returns Array of connection IDs that may be leaking
   */
  private detectLeaks(): string[] {
    const leaks: string[] = [];
    const now = Date.now();

    const activeConnectionsArray = Array.from(this.activeConnections.entries());
    for (const [connectionId, info] of activeConnectionsArray) {
      const duration = now - info.acquiredAt.getTime();
      if (duration > this.leakDetectionTimeout) {
        leaks.push(connectionId);
      }
    }

    return leaks;
  }

  /**
   * Check current utilization and log warnings if needed
   */
  private checkUtilization(): void {
    const metrics = this.getMetrics();

    if (metrics.utilizationPercentage >= this.criticalThreshold * 100) {
      if (this.shouldAlert("critical-utilization")) {
        console.error(
          `[CONNECTION] Pool utilization at ${metrics.utilizationPercentage}% (critical threshold: ${this.criticalThreshold * 100}%)`,
        );
        this.logCriticalState();
        this.recordAlert("critical-utilization");
      }
    } else if (metrics.utilizationPercentage >= this.warningThreshold * 100) {
      if (this.shouldAlert("warning-utilization")) {
        console.warn(
          `[CONNECTION] Pool utilization at ${metrics.utilizationPercentage}% (warning threshold: ${this.warningThreshold * 100}%)`,
        );
        this.recordAlert("warning-utilization");
      }
    }
  }

  /**
   * Update alert states based on current utilization
   */
  private updateAlertStates(): void {
    const metrics = this.getMetrics();
    const now = Date.now();

    // Update warning alert state
    if (metrics.utilizationPercentage >= this.warningThreshold * 100) {
      if (!this.warningAlert.exceededAt) {
        this.warningAlert.exceededAt = new Date();
      }
      this.warningAlert.duration = now - this.warningAlert.exceededAt.getTime();
      this.warningAlert.alertCount++;
    } else {
      // Reset warning alert
      this.warningAlert.exceededAt = null;
      this.warningAlert.duration = 0;
    }

    // Update critical alert state
    if (metrics.utilizationPercentage >= this.criticalThreshold * 100) {
      if (!this.criticalAlert.exceededAt) {
        this.criticalAlert.exceededAt = new Date();
      }
      this.criticalAlert.duration =
        now - this.criticalAlert.exceededAt.getTime();
      this.criticalAlert.alertCount++;
    } else {
      // Reset critical alert
      this.criticalAlert.exceededAt = null;
      this.criticalAlert.duration = 0;
    }
  }

  /**
   * Scan for potential connection leaks
   * Runs periodically to detect connections held too long
   */
  private scanForLeaks(): void {
    const now = Date.now();

    // Only scan every 30 seconds to avoid log spam
    if (now - this.lastLeakScan.getTime() < this.leakScanInterval) {
      return;
    }

    this.lastLeakScan = new Date();

    const activeConnectionsArray = Array.from(this.activeConnections.entries());
    for (const [connectionId, info] of activeConnectionsArray) {
      const duration = now - info.acquiredAt.getTime();

      if (duration > this.leakDetectionTimeout) {
        if (this.shouldAlert(`leak-${connectionId}`)) {
          console.error("[CONNECTION LEAK] Connection held too long:", {
            connectionId,
            duration: `${Math.round(duration / 1000)}s`,
            context: info.context,
            tenantId: info.tenantId,
            acquiredAt: info.acquiredAt.toISOString(),
            stackTrace: info.stackTrace || "Not captured",
          });
          this.recordAlert(`leak-${connectionId}`);
        }
      }
    }
  }

  /**
   * Log detailed information during critical state
   */
  private logCriticalState(): void {
    const activeDetails = this.getActiveConnectionDetails();
    console.error("[CONNECTION CRITICAL] Pool exhausted:", {
      activeConnections: activeDetails.length,
      connections: activeDetails.map((conn) => ({
        id: conn.id,
        heldFor: `${Math.round((Date.now() - conn.acquiredAt.getTime()) / 1000)}s`,
        context: conn.context,
        tenantId: conn.tenantId,
        stackTrace: conn.stackTrace ? "Available" : "Not captured",
      })),
    });
  }

  /**
   * Check if an alert should be logged (respects cooldown period)
   *
   * @param alertKey - Unique key for the alert type
   * @returns true if alert should be logged
   */
  private shouldAlert(alertKey: string): boolean {
    const lastAlert = this.lastAlertTime.get(alertKey);
    if (!lastAlert) {
      return true;
    }

    const timeSinceLastAlert = Date.now() - lastAlert.getTime();
    return timeSinceLastAlert >= this.alertCooldown;
  }

  /**
   * Record that an alert was logged
   *
   * @param alertKey - Unique key for the alert type
   */
  private recordAlert(alertKey: string): void {
    this.lastAlertTime.set(alertKey, new Date());
  }

  /**
   * Add an event to the connection history
   * Maintains a rolling window of events
   */
  private addToHistory(event: ConnectionEvent): void {
    this.connectionHistory.push(event);

    // Trim history if it exceeds max size
    if (this.connectionHistory.length > this.maxHistorySize) {
      this.connectionHistory = this.connectionHistory.slice(
        -this.maxHistorySize,
      );
    }
  }

  /**
   * Reset the monitor (useful for testing)
   * @internal
   */
  public reset(): void {
    this.activeConnections.clear();
    this.connectionHistory = [];
    this.warningAlert = {
      threshold: 0.8,
      exceededAt: null,
      duration: 0,
      alertCount: 0,
    };
    this.criticalAlert = {
      threshold: 0.95,
      exceededAt: null,
      duration: 0,
      alertCount: 0,
    };
    this.lastLeakScan = new Date();
    this.lastAlertTime.clear();
    console.log("[CONNECTION MONITOR] Reset");
  }

  /**
   * Get detailed information about active connections (for debugging)
   * @internal
   */
  public getActiveConnectionDetails(): ConnectionInfo[] {
    return Array.from(this.activeConnections.values());
  }
}
