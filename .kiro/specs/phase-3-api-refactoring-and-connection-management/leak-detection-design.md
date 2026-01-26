# Connection Leak Detection and Alerting Design

## Overview

This document describes the enhanced leak detection and alerting system for Task 4. While Task 3 implemented basic leak detection, Task 4 adds:

- Enhanced warning threshold logic (80% utilization)
- Enhanced critical threshold logic (95% utilization)
- Long-held connection detection (60s)
- Stack trace tracking for debugging
- Comprehensive alerting and logging

## Current Implementation (Task 3)

The ConnectionMonitor already includes:

- ✓ Basic leak detection (`detectLeaks()` method)
- ✓ Utilization threshold checking (80% warning, 95% critical)
- ✓ Long-held connection detection (60s timeout)
- ✓ Health status assessment with warnings
- ✓ Connection lifecycle logging

## Enhanced Features (Task 4)

### 1. Warning Threshold Logic (80% Utilization)

**Current Behavior**:

- Logs warning when utilization reaches 80%
- Includes warning in health status response

**Enhancements**:

- Add periodic monitoring to detect sustained high utilization
- Track how long utilization has been above threshold
- Escalate warnings if utilization remains high for extended periods

**Implementation**:

```typescript
interface UtilizationAlert {
  threshold: number;
  exceededAt: Date | null;
  duration: number; // ms above threshold
  alertCount: number;
}

private warningAlert: UtilizationAlert = {
  threshold: 0.8,
  exceededAt: null,
  duration: 0,
  alertCount: 0
};
```

### 2. Critical Threshold Logic (95% Utilization)

**Current Behavior**:

- Logs error when utilization reaches 95%
- Sets health status to 'critical'

**Enhancements**:

- Track critical state duration
- Provide detailed context about which connections are active
- Log stack traces of long-held connections during critical state

**Implementation**:

```typescript
private criticalAlert: UtilizationAlert = {
  threshold: 0.95,
  exceededAt: null,
  duration: 0,
  alertCount: 0
};

private logCriticalState(): void {
  const activeDetails = this.getActiveConnectionDetails();
  console.error('[CONNECTION CRITICAL] Pool exhausted:', {
    activeConnections: activeDetails.length,
    connections: activeDetails.map(conn => ({
      id: conn.id,
      heldFor: Date.now() - conn.acquiredAt.getTime(),
      context: conn.context,
      tenantId: conn.tenantId
    }))
  });
}
```

### 3. Long-Held Connection Detection (60s)

**Current Behavior**:

- Detects connections held longer than 60 seconds
- Logs error when connection is released after 60s
- Includes in potentialLeaks array

**Enhancements**:

- Proactive detection: Log warnings while connection is still held
- Track stack traces for debugging
- Periodic scanning for long-held connections

**Implementation**:

```typescript
private lastLeakScan: Date = new Date();
private readonly leakScanInterval: number = 30000; // 30 seconds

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
      console.error('[CONNECTION LEAK] Connection held too long:', {
        connectionId,
        duration: `${Math.round(duration / 1000)}s`,
        context: info.context,
        tenantId: info.tenantId,
        acquiredAt: info.acquiredAt.toISOString()
      });
    }
  }
}
```

### 4. Connection Stack Trace Tracking

**Purpose**: Enable debugging by tracking where connections are acquired

**Implementation**:

```typescript
interface ConnectionInfo {
  id: string;
  acquiredAt: Date;
  context: string;
  tenantId?: string;
  stackTrace?: string; // NEW: Capture stack trace
}

public trackAcquisition(
  connectionId: string,
  context: string,
  tenantId?: string,
  captureStack: boolean = false // NEW: Optional stack capture
): void {
  const now = new Date();

  // Capture stack trace if requested (expensive operation)
  let stackTrace: string | undefined;
  if (captureStack) {
    const stack = new Error().stack;
    stackTrace = stack?.split('\n').slice(2, 10).join('\n'); // First 8 frames
  }

  this.activeConnections.set(connectionId, {
    id: connectionId,
    acquiredAt: now,
    context,
    tenantId,
    stackTrace
  });

  // ... rest of implementation
}
```

**Usage**:

```typescript
// Normal tracking (no stack trace)
monitor.trackAcquisition("conn-123", "getDiagnosticTenantContext(tenant-1)");

// With stack trace (for debugging leaks)
monitor.trackAcquisition(
  "conn-123",
  "getDiagnosticTenantContext(tenant-1)",
  "tenant-1",
  true,
);
```

### 5. Enhanced Alerting System

**Alert Levels**:

1. **INFO**: Normal operation, utilization < 80%
2. **WARNING**: High utilization (80-94%) or connections held 30-60s
3. **ERROR**: Critical utilization (95%+) or connections held >60s

**Alert Frequency Control**:

```typescript
private lastAlertTime: Map<string, Date> = new Map();
private readonly alertCooldown: number = 60000; // 1 minute

private shouldAlert(alertKey: string): boolean {
  const lastAlert = this.lastAlertTime.get(alertKey);
  if (!lastAlert) {
    return true;
  }

  const timeSinceLastAlert = Date.now() - lastAlert.getTime();
  return timeSinceLastAlert >= this.alertCooldown;
}

private recordAlert(alertKey: string): void {
  this.lastAlertTime.set(alertKey, new Date());
}
```

### 6. Comprehensive Logging Strategy

**Log Levels and Conditions**:

```typescript
// INFO: Connection lifecycle
console.log(
  "[CONNECTION] Acquired: conn-123 for getDiagnosticTenantContext(tenant-1)",
);
console.log("[CONNECTION] Released: conn-123 after 250ms");

// WARN: High utilization
console.warn("[CONNECTION] Pool utilization at 85% (warning threshold: 80%)");

// WARN: Connection held 30-60s
console.warn("[CONNECTION] Connection held for 45s:", {
  connectionId: "conn-123",
  context: "getDiagnosticTenantContext(tenant-1)",
  duration: "45s",
});

// ERROR: Critical utilization
console.error(
  "[CONNECTION] Pool utilization at 100% (critical threshold: 95%)",
);

// ERROR: Connection leak detected
console.error("[CONNECTION LEAK] Connection held too long:", {
  connectionId: "conn-123",
  duration: "75s",
  context: "getDiagnosticTenantContext(tenant-1)",
  tenantId: "tenant-1",
  acquiredAt: "2024-01-26T10:30:00.000Z",
  stackTrace: "...", // If captured
});
```

## Integration with Existing Code

### Modifications to ConnectionMonitor

1. **Add alert tracking fields**:

```typescript
private warningAlert: UtilizationAlert;
private criticalAlert: UtilizationAlert;
private lastLeakScan: Date;
private lastAlertTime: Map<string, Date>;
```

2. **Enhance trackAcquisition()**:

```typescript
public trackAcquisition(
  connectionId: string,
  context: string,
  tenantId?: string,
  captureStack: boolean = false
): void {
  // ... existing code ...

  // NEW: Scan for leaks periodically
  this.scanForLeaks();

  // NEW: Check and update alert states
  this.updateAlertStates();
}
```

3. **Add new methods**:

```typescript
private scanForLeaks(): void { /* ... */ }
private updateAlertStates(): void { /* ... */ }
private logCriticalState(): void { /* ... */ }
private shouldAlert(alertKey: string): boolean { /* ... */ }
private recordAlert(alertKey: string): void { /* ... */ }
```

## Testing Strategy

### Test Scenarios

1. **Warning Threshold Test**:
   - Simulate 8 concurrent connections (80% utilization)
   - Verify warning log appears
   - Verify health status shows 'warning'

2. **Critical Threshold Test**:
   - Simulate 10 concurrent connections (100% utilization)
   - Verify error log appears
   - Verify health status shows 'critical'
   - Verify detailed connection info is logged

3. **Long-Held Connection Test**:
   - Acquire connection and hold for 65 seconds
   - Verify leak detection log appears
   - Verify connection appears in potentialLeaks array

4. **Stack Trace Capture Test**:
   - Acquire connection with captureStack=true
   - Verify stack trace is stored
   - Verify stack trace appears in leak logs

5. **Alert Cooldown Test**:
   - Trigger same alert multiple times rapidly
   - Verify alert only logs once per cooldown period

## Requirements Mapping

- **Requirement 21.1**: Warning threshold logic (80% utilization) ✓
- **Requirement 21.2**: Critical threshold logic (95% utilization) ✓
- **Requirement 21.3**: Long-held connection detection (60s) ✓
- **Requirement 21.4**: Connection stack trace tracking ✓
- **Requirement 20.7**: Log potential leaks for connections held >60s ✓

## Implementation Notes

1. **Stack trace capture is optional** because it's an expensive operation. Only enable for debugging.
2. **Alert cooldown prevents log spam** during sustained high load.
3. **Periodic leak scanning** (every 30s) provides proactive detection without overwhelming logs.
4. **Detailed logging during critical state** helps diagnose which operations are holding connections.

## Performance Considerations

- Stack trace capture adds ~1-2ms overhead per acquisition (only when enabled)
- Leak scanning runs every 30s, adding minimal overhead
- Alert cooldown prevents excessive logging
- All operations remain non-blocking and fast
