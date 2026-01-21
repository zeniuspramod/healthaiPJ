# Parallel Development Guide - Home Collection Management

## Overview

This guide explains how to run parallel development streams for the Home Collection Management System, with one team/agent working on APIs and another on UI components.

## Development Streams

### Stream 1: API Development

**Focus:** Backend API endpoints
**Task File:** `API_TASKS.md`
**Location:** `apps/diagnostic-center/app/api/home-collection/`
**Dependencies:** ✅ Service layer complete

### Stream 2: UI Development

**Focus:** Frontend components and pages
**Task File:** `UI_TASKS.md`
**Location:** `apps/diagnostic-center/app/dashboard/` and `components/`
**Dependencies:** 🔄 Can use mock APIs initially

## Shared Packages

Both streams use these shared packages:

### `@healthai/services`

- **Status:** ✅ Complete - No changes needed
- **Used by:** Both API and UI
- **Contains:** `HomeCollectionService` with all methods implemented

### `@healthai/ui`

- **Status:** ✅ Available
- **Used by:** UI stream
- **Contains:** Button, Card, Input, Badge, Dialog, etc.

### `@healthai/database`

- **Status:** ✅ Available
- **Used by:** API stream (via services)
- **Contains:** Prisma client and types

## Communication Protocol

### API → UI Integration Points

When an API endpoint is completed:

1. **API Team:** Mark task as complete in `API_TASKS.md`
2. **API Team:** Update this file with endpoint status
3. **UI Team:** Replace mock with real API call
4. **UI Team:** Test integration

### Endpoint Status Tracker

| Endpoint                                      | Status         | API Complete | UI Integrated |
| --------------------------------------------- | -------------- | ------------ | ------------- |
| GET /api/home-collection/appointments         | ✅ Done        | ✅           | 🔄            |
| POST /api/home-collection/assign-phlebotomist | ✅ Done        | ✅           | 🔄            |
| POST /api/home-collection/routes              | 🔄 In Progress | ❌           | ❌            |
| PATCH /api/home-collection/status             | 🔄 In Progress | ❌           | ❌            |
| POST /api/home-collection/samples/submit      | 🔄 In Progress | ❌           | ❌            |
| POST /api/home-collection/samples/receive     | 🔄 In Progress | ❌           | ❌            |
| GET /api/home-collection/metrics              | 🔄 In Progress | ❌           | ❌            |

## Mock API Strategy for UI Development

UI team can start immediately using mock APIs:

### Mock Implementation

**Location:** `apps/diagnostic-center/lib/mock-home-collection-api.ts`

```typescript
export const mockHomeCollectionAPI = {
  async createRoute(appointmentIds: string[], phlebotomistId: string) {
    await delay(500); // Simulate network
    return {
      routeId: `ROUTE-${Date.now()}`,
      appointments: appointmentIds.map((id, idx) => ({
        id,
        sequenceNumber: idx + 1,
        patientName: `Patient ${idx + 1}`,
        address: `123 Street ${idx + 1}`,
        estimatedArrival: new Date().toISOString(),
        navigationUrl: `https://www.google.com/maps/dir/?api=1&destination=123+Street`,
      })),
    };
  },

  async updateStatus(appointmentId: string, status: string, metadata?: any) {
    await delay(500);
    return {
      success: true,
      appointment: { id: appointmentId, status, ...metadata },
    };
  },

  async submitSamples(labOrderIds: string[]) {
    await delay(500);
    return {
      submissionId: `SUB-${Date.now()}`,
      count: labOrderIds.length,
      samples: labOrderIds.map((id) => ({
        orderNumber: `ORD-${id}`,
        barcodeNumber: `BC-${id}`,
        patientName: "Mock Patient",
        tests: ["CBC", "Lipid Profile"],
      })),
    };
  },

  async receiveSample(barcodeNumber: string) {
    await delay(500);
    return {
      success: true,
      sample: {
        id: "mock-id",
        barcodeNumber,
        orderNumber: "ORD-123",
        patientName: "Mock Patient",
        tests: ["CBC"],
        receivedAt: new Date().toISOString(),
        status: "received",
      },
    };
  },

  async getMetrics(filters: any) {
    await delay(500);
    return {
      totalCollections: 100,
      completedCollections: 85,
      cancelledCollections: 5,
      cancellationRate: 5,
      averageCollectionsPerRoute: 8.5,
      averageTimePerCollection: 45,
      phlebotomistPerformance: [],
      statusBreakdown: {
        scheduled: 10,
        en_route: 5,
        collected: 70,
        completed: 10,
        cancelled: 5,
      },
      areaBreakdown: [],
    };
  },
};

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
```

### Using Mock vs Real API

```typescript
// Feature flag approach
const USE_MOCK_API = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";

const api = USE_MOCK_API ? mockHomeCollectionAPI : realHomeCollectionAPI;
```

## Development Workflow

### Week 1: Setup & Parallel Start

**API Team:**

1. Set up API endpoint structure
2. Implement POST /api/home-collection/routes
3. Write tests for routes endpoint

**UI Team:**

1. Set up mock API file
2. Build Front Desk Operations Dashboard (Task 9.1)
3. Build Route Management Modal (Task 9.2) with mock

### Week 2: Core Features

**API Team:**

1. Implement PATCH /api/home-collection/status
2. Implement POST /api/home-collection/samples/submit
3. Write tests

**UI Team:**

1. Build Phlebotomist Route View (Task 10.1) with mock
2. Implement Status Update Functionality (Task 10.2) with mock
3. Build Sample Submission View (Task 11.1) with mock

### Week 3: Integration & Advanced Features

**API Team:**

1. Implement POST /api/home-collection/samples/receive
2. Implement GET /api/home-collection/metrics
3. Complete all tests

**UI Team:**

1. Build Lab Sample Reception View (Task 12.1) with mock
2. Build Metrics Dashboard (Task 14.1) with mock
3. Start replacing mocks with real APIs

### Week 4: Integration & Testing

**Both Teams:**

1. Replace all mocks with real APIs
2. Integration testing
3. Mobile testing (UI team)
4. Performance testing
5. Bug fixes

## Testing Strategy

### API Testing (API Team)

- Unit tests for each endpoint
- Integration tests with service layer
- Authentication/authorization tests
- Error handling tests
- Rate limiting tests

### UI Testing (UI Team)

- Component tests with React Testing Library
- Mock API integration tests
- Real API integration tests
- Mobile responsiveness tests
- Accessibility tests

### End-to-End Testing (Both Teams)

- Complete user workflows
- Cross-browser testing
- Performance testing
- Load testing

## Communication Channels

### Daily Sync

- 15-minute standup
- Share progress on endpoints/components
- Identify blockers
- Update status tracker

### Integration Points

- API team notifies when endpoint is ready
- UI team tests and provides feedback
- Both teams update status tracker

### Code Reviews

- API team reviews API PRs
- UI team reviews UI PRs
- Cross-team reviews for integration points

## Git Workflow

### Branch Strategy

```
main
├── feature/api-routes-endpoint
├── feature/api-status-endpoint
├── feature/api-samples-submit
├── feature/api-samples-receive
├── feature/api-metrics
├── feature/ui-operations-dashboard
├── feature/ui-route-modal
├── feature/ui-phlebotomist-view
├── feature/ui-sample-submission
├── feature/ui-lab-reception
└── feature/ui-metrics-dashboard
```

### Merge Strategy

- API branches can merge independently
- UI branches can merge with mocks
- Integration branches merge after both API and UI are ready

## Troubleshooting

### Issue: UI needs API that's not ready

**Solution:** Use mock API with same interface

### Issue: API interface changes

**Solution:** Update mock API first, notify UI team

### Issue: Integration test failures

**Solution:** Both teams debug together, check request/response formats

### Issue: Shared package needs update

**Solution:** Coordinate change, update both streams

## Success Metrics

- [ ] All 5 API endpoints implemented and tested
- [ ] All 7 UI components implemented and tested
- [ ] All mocks replaced with real APIs
- [ ] Integration tests passing
- [ ] Mobile tests passing
- [ ] Performance benchmarks met
- [ ] Zero critical bugs

## Contact Points

**API Team Lead:** [Name]
**UI Team Lead:** [Name]
**Integration Coordinator:** [Name]

## Resources

- **API Tasks:** `API_TASKS.md`
- **UI Tasks:** `UI_TASKS.md`
- **Requirements:** `requirements.md`
- **Design:** `design.md`
- **Service Layer:** `packages/services/src/diagnostic/home-collection-service.ts`
