# AIAgentAnalyticsService Design

## Overview

Single focused service for AI agent analytics - designed to stay small and maintainable.

## Design Principles

### ✅ Keep It Small

- **Target Size**: 200-300 lines
- **Maximum Size**: Under 500 lines (per Platform Standards)
- **Single Responsibility**: AI agent performance analytics only

### ✅ Avoid Service Bloat

- Only 3 core methods (not 10+)
- Reuse existing services where possible
- No business logic duplication
- Focused queries only

### ✅ Composable Design

- Methods can be used independently
- Clear separation of concerns
- Easy to test in isolation

## Service Structure

```typescript
/**
 * AIAgentAnalyticsService
 *
 * Purpose: Provide analytics for AI agent performance
 *
 * Responsibilities:
 * - Agent conversation statistics
 * - Agent performance metrics
 * - Handoff analytics
 *
 * Business Rules:
 * - All queries are tenant-scoped
 * - Reuses ConversationService for base metrics
 * - Aggregates agent-specific data
 */
export class AIAgentAnalyticsService {
  /**
   * Get comprehensive AI agent analytics
   *
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters (agentId, channel, date range)
   * @returns Complete analytics dashboard data
   *
   * Business Logic:
   * - Combines conversation stats from ConversationService
   * - Adds agent-specific performance metrics
   * - Calculates handoff rates
   * - Aggregates tool usage
   *
   * Performance:
   * - Uses efficient groupBy queries
   * - Minimal database round trips
   * - Caches agent details lookup
   */
  static async getAgentAnalytics(
    tenantId: string,
    filters: {
      agentId?: string;
      channel?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<{
    overview: {
      totalConversations: number;
      completedConversations: number;
      abandonedConversations: number;
      avgDuration: number;
      completionRate: string;
      handoffRate: string;
    };
    byChannel: Array<{
      channel: string;
      count: number;
      avgDuration: number;
    }>;
    bySentiment: Array<{
      sentiment: string;
      count: number;
    }>;
    agentMetrics: Array<{
      agentId: string;
      agentName: string;
      agentType: string;
      conversationCount: number;
      avgDuration: number;
      avgMessages: number;
    }>;
    toolUsageCount: number;
  }>;

  /**
   * Get agent-specific performance stats
   *
   * @param tenantId - Tenant identifier
   * @param agentId - Agent identifier
   * @param dateRange - Optional date range filter
   * @returns Agent performance metrics
   *
   * Business Logic:
   * - Calculates conversation success rate
   * - Tracks average response time
   * - Measures handoff frequency
   *
   * Use Case:
   * - Agent detail pages
   * - Performance monitoring
   * - Agent comparison
   */
  static async getAgentPerformance(
    tenantId: string,
    agentId: string,
    dateRange?: {
      startDate: Date;
      endDate: Date;
    },
  ): Promise<{
    agentId: string;
    agentName: string;
    totalConversations: number;
    completedConversations: number;
    avgDuration: number;
    avgMessages: number;
    successRate: string;
    handoffCount: number;
    topTools: Array<{ tool: string; count: number }>;
  }>;

  /**
   * Get handoff analytics
   *
   * @param tenantId - Tenant identifier
   * @param filters - Optional filters
   * @returns Handoff metrics
   *
   * Business Logic:
   * - Tracks agent-to-agent handoffs
   * - Identifies handoff patterns
   * - Calculates handoff success rate
   *
   * Use Case:
   * - Optimize agent routing
   * - Identify bottlenecks
   * - Improve handoff rules
   */
  static async getHandoffMetrics(
    tenantId: string,
    filters: {
      fromAgentId?: string;
      toAgentId?: string;
      startDate?: Date;
      endDate?: Date;
    },
  ): Promise<{
    totalHandoffs: number;
    successfulHandoffs: number;
    failedHandoffs: number;
    avgHandoffTime: number;
    topHandoffPairs: Array<{
      fromAgent: string;
      toAgent: string;
      count: number;
    }>;
  }>;
}
```

## Implementation Strategy

### Phase 1: Core Method (Day 1)

Implement `getAgentAnalytics()`:

1. Reuse `ConversationService.getAnalytics()` for base metrics
2. Add agent-specific groupBy query
3. Fetch agent details in single query
4. Calculate handoff stats
5. Aggregate tool usage

**Estimated Lines**: ~100 lines

### Phase 2: Agent Performance (Day 1)

Implement `getAgentPerformance()`:

1. Query conversations for specific agent
2. Calculate success metrics
3. Aggregate tool usage
4. Format response

**Estimated Lines**: ~80 lines

### Phase 3: Handoff Metrics (Day 2)

Implement `getHandoffMetrics()`:

1. Query conversations with handoffs
2. Parse agent paths
3. Calculate handoff success
4. Identify top pairs

**Estimated Lines**: ~70 lines

### Total Estimated Size

- Methods: ~250 lines
- Type definitions: ~30 lines
- Imports/exports: ~10 lines
- JSDoc comments: ~40 lines
- **Total**: ~330 lines ✅ (Well under 500 limit)

## Why Not Multiple Services?

### ❌ Bad: Split into Multiple Services

```typescript
// DON'T DO THIS - Creates unnecessary complexity
AgentConversationAnalyticsService;
AgentPerformanceAnalyticsService;
AgentHandoffAnalyticsService;
AgentToolUsageAnalyticsService;
```

**Problems**:

- 4 services instead of 1
- Duplicated database queries
- Harder to maintain
- More files to navigate
- Violates DRY principle

### ✅ Good: Single Focused Service

```typescript
// DO THIS - Single focused service
AIAgentAnalyticsService;
```

**Benefits**:

- All analytics in one place
- Shared query logic
- Easy to find
- Under 500 lines
- Follows SRP (Single Responsibility: AI Agent Analytics)

## Service Size Guidelines

### When to Split a Service

Split when:

- ✅ Service exceeds 500 lines
- ✅ Service has multiple unrelated responsibilities
- ✅ Service has complex business logic that can be isolated

### When NOT to Split

Don't split when:

- ❌ Service is under 500 lines
- ❌ Methods are closely related
- ❌ Splitting would create duplication
- ❌ Splitting would make code harder to understand

## Testing Strategy

### Unit Tests

```typescript
describe("AIAgentAnalyticsService", () => {
  describe("getAgentAnalytics", () => {
    it("should return analytics for all agents");
    it("should filter by agentId");
    it("should filter by channel");
    it("should filter by date range");
    it("should calculate correct rates");
  });

  describe("getAgentPerformance", () => {
    it("should return performance for specific agent");
    it("should calculate success rate");
    it("should aggregate tool usage");
  });

  describe("getHandoffMetrics", () => {
    it("should track handoff patterns");
    it("should calculate handoff success rate");
    it("should identify top handoff pairs");
  });
});
```

### Integration Tests

- Test with real database
- Verify query performance
- Test with large datasets

## Performance Considerations

### Efficient Queries

- Use `groupBy` for aggregations
- Minimize database round trips
- Cache agent details lookup
- Use indexes on frequently queried fields

### Caching Strategy

```typescript
// Cache agent details for 5 minutes
const agents = await db.agent.findMany({
  where: { id: { in: agentIds } },
  select: { id: true, name: true, agentType: true },
});
```

### Query Optimization

- Use `select` to fetch only needed fields
- Combine related queries where possible
- Use `include` instead of separate queries

## Migration from API Route

### Before (API Route)

```typescript
// ❌ Direct database access in API route
const { db } = await getDiagnosticTenantContext(user.tenantId);
const agentStats = await db.conversation.groupBy({ ... });
const agents = await db.agent.findMany({ ... });
```

### After (Service Layer)

```typescript
// ✅ Service layer handles all database access
const analytics = await AIAgentAnalyticsService.getAgentAnalytics(
  user.tenantId,
  { agentId, channel, startDate, endDate },
);
```

## Maintenance Guidelines

### Adding New Methods

Before adding a new method, ask:

1. Is it related to AI agent analytics? ✅ Add it
2. Will it keep service under 500 lines? ✅ Add it
3. Can it reuse existing queries? ✅ Add it
4. Is it a different domain? ❌ Create new service

### Refactoring Triggers

Refactor when:

- Service approaches 450 lines (warning threshold)
- New unrelated responsibility needed
- Methods become too complex (>50 lines)

## Related Services

### Reuses

- `ConversationService.getAnalytics()` - Base conversation metrics

### Used By

- `/api/aiagents/analytics/route.ts` - Analytics API endpoint

### Related

- `AgentService` - Agent CRUD operations
- `ConversationService` - Conversation management

---

**Status**: Design Complete
**Target Size**: 250-330 lines
**Compliance**: ✅ Under 500 line limit
**Principle**: Single focused service, no bloat
