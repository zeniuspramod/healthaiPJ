# Home Collection Management - API Endpoints Documentation

## Overview

This document provides comprehensive API documentation for the Home Collection Management System in the diagnostic-center portal. The system enables efficient scheduling, route planning, sample collection tracking, and submission workflows for home-based diagnostic sample collection services.

**Base URL:** `/api/home-collection`

**Authentication:** All endpoints require authentication via session token

**Rate Limiting:** Applied per endpoint (see individual endpoint details)

**Multi-tenancy:** All operations are scoped to the authenticated user's tenant

---

## Table of Contents

1. [Appointment Management](#appointment-management)
2. [Phlebotomist Assignment](#phlebotomist-assignment)
3. [Route Management](#route-management)
4. [Status Tracking](#status-tracking)
5. [Sample Submission](#sample-submission)
6. [Sample Reception](#sample-reception)
7. [Metrics & Analytics](#metrics--analytics)
8. [Error Handling](#error-handling)
9. [Rate Limits](#rate-limits)

---

## Appointment Management

### GET /api/home-collection/appointments

Retrieve home collection appointments with comprehensive filtering and pagination support.

**Authentication:** Required  
**Rate Limit:** 60 requests/minute  
**Cache:** 60 seconds (public, stale-while-revalidate)

**Query Parameters:**

| Parameter        | Type              | Required | Description                            |
| ---------------- | ----------------- | -------- | -------------------------------------- |
| `date`           | string (ISO date) | No       | Filter by specific date (YYYY-MM-DD)   |
| `startDate`      | string (ISO date) | No       | Start of date range filter             |
| `endDate`        | string (ISO date) | No       | End of date range filter               |
| `areaCode`       | string            | No       | Filter by pincode/area code            |
| `status`         | string            | No       | Filter by appointment status           |
| `phlebotomistId` | string            | No       | Filter by assigned phlebotomist        |
| `routeId`        | string            | No       | Filter by route ID                     |
| `patientSearch`  | string            | No       | Search by patient name or phone        |
| `page`           | number            | No       | Page number (default: 1)               |
| `pageSize`       | number            | No       | Items per page (default: 50, max: 100) |

**Response:**

```json
{
  "appointments": [
    {
      "id": "apt_123",
      "appointmentNumber": "HC-2025-001",
      "appointmentDate": "2025-01-28T00:00:00.000Z",
      "appointmentTime": "09:00-11:00",
      "patient": {
        "id": "pat_456",
        "firstName": "Rajesh",
        "lastName": "Kumar",
        "phone": "+91-9876543210"
      },
      "collectionAddress": "Flat 301, Sunrise Apartments, MG Road",
      "collectionPincode": "560001",
      "collectionLandmark": "Near Metro Station",
      "homeCollectionSlot": {
        "id": "slot_789",
        "areaCode": "560001",
        "areaName": "MG Road, Bangalore",
        "timeWindow": "09:00-11:00",
        "routeId": "route_abc",
        "phlebotomistId": "phleb_xyz",
        "routeStatus": "planned"
      },
      "labOrder": {
        "id": "order_101",
        "orderNumber": "LO-2025-001",
        "barcodeNumber": "HC-20250128-A3F9",
        "status": "pending",
        "phlebotomistId": "phleb_xyz",
        "routeId": "route_abc",
        "items": [
          {
            "test": {
              "name": "Complete Blood Count (CBC)"
            }
          }
        ]
      },
      "status": "scheduled"
    }
  ],
  "total": 125,
  "page": 1,
  "pageSize": 50,
  "totalPages": 3
}
```

**Status Codes:**

- `200` - Success
- `400` - Bad request (invalid parameters)
- `401` - Unauthorized
- `500` - Server error

**Example Request:**

```bash
GET /api/home-collection/appointments?startDate=2025-01-20&endDate=2025-01-31&areaCode=560001&status=scheduled&page=1&pageSize=20
```

**Validates:** Requirements 1.1, 1.2, 1.3, 1.4, 1.5, 1.6

---

## Phlebotomist Assignment

### POST /api/home-collection/assign-phlebotomist

Assign a phlebotomist to one or more home collection appointments. Automatically sends WhatsApp notification to the assigned phlebotomist.

**Authentication:** Required  
**Rate Limit:** 30 requests/minute (sensitive operation)

**Request Body:**

```json
{
  "appointmentIds": ["apt_123", "apt_456", "apt_789"],
  "phlebotomistId": "phleb_xyz"
}
```

**Parameters:**

| Field            | Type     | Required | Description                                    |
| ---------------- | -------- | -------- | ---------------------------------------------- |
| `appointmentIds` | string[] | Yes      | Array of appointment IDs to assign (non-empty) |
| `phlebotomistId` | string   | Yes      | ID of the phlebotomist to assign               |

**Response:**

```json
{
  "success": true,
  "message": "Successfully assigned phlebotomist to 3 appointments",
  "updatedCount": 3
}
```

**Status Codes:**

- `200` - Success
- `400` - Bad request (missing or invalid parameters)
- `401` - Unauthorized
- `404` - Phlebotomist or appointments not found
- `500` - Server error

**Notification Behavior:**

- Sends WhatsApp notification to phlebotomist with appointment details
- Includes appointment date, time, area, and count
- Falls back gracefully if notification fails (doesn't fail the assignment)

**Example Request:**

```bash
POST /api/home-collection/assign-phlebotomist
Content-Type: application/json

{
  "appointmentIds": ["apt_123", "apt_456"],
  "phlebotomistId": "phleb_xyz"
}
```

**Validates:** Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6

---

## Route Management

### POST /api/home-collection/routes

Create a route from home collection appointments. Groups appointments geographically and generates navigation URLs for each stop.

**Authentication:** Required  
**Rate Limit:** 30 requests/minute (sensitive operation)

**Request Body:**

```json
{
  "appointmentIds": ["apt_123", "apt_456", "apt_789"],
  "phlebotomistId": "phleb_xyz"
}
```

**Parameters:**

| Field            | Type     | Required | Description                                   |
| ---------------- | -------- | -------- | --------------------------------------------- |
| `appointmentIds` | string[] | Yes      | Array of appointment IDs to include in route  |
| `phlebotomistId` | string   | Yes      | ID of the phlebotomist to assign to the route |

**Response:**

```json
{
  "routeId": "route_abc123",
  "appointments": [
    {
      "id": "apt_123",
      "sequenceNumber": 1,
      "patientName": "Rajesh Kumar",
      "address": "Flat 301, Sunrise Apartments, MG Road, Near Metro Station, 560001",
      "estimatedArrival": "2025-01-28T09:00:00.000Z",
      "navigationUrl": "https://www.google.com/maps/dir/?api=1&destination=Flat+301%2C+Sunrise+Apartments%2C+MG+Road%2C+Near+Metro+Station%2C+560001"
    },
    {
      "id": "apt_456",
      "sequenceNumber": 2,
      "patientName": "Priya Sharma",
      "address": "House 42, Green Park Colony, Indiranagar, 560038",
      "estimatedArrival": "2025-01-28T09:45:00.000Z",
      "navigationUrl": "https://www.google.com/maps/dir/?api=1&destination=House+42%2C+Green+Park+Colony%2C+Indiranagar%2C+560038"
    }
  ]
}
```

**Navigation URL Format:**

- Google Maps format: `https://www.google.com/maps/dir/?api=1&destination={encoded_address}`
- Opens directly in Google Maps app on mobile devices
- Works on both Android and iOS

**Estimated Arrival Calculation:**

- Assumes 30 minutes per collection
- Adds 15 minutes travel time between locations
- Based on slot's estimated start time

**Status Codes:**

- `200` - Success
- `400` - Bad request (missing parameters, appointments not in same area/time)
- `401` - Unauthorized
- `404` - Appointments or phlebotomist not found
- `500` - Server error

**Example Request:**

```bash
POST /api/home-collection/routes
Content-Type: application/json

{
  "appointmentIds": ["apt_123", "apt_456", "apt_789"],
  "phlebotomistId": "phleb_xyz"
}
```

**Validates:** Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7

---

## Status Tracking

### PATCH /api/home-collection/status

Update the status of a home collection appointment. Automatically sends patient notifications based on status change.

**Authentication:** Required  
**Rate Limit:** 30 requests/minute (sensitive operation)

**Request Body:**

```json
{
  "appointmentId": "apt_123",
  "status": "collected",
  "barcodeNumber": "HC-20250128-A3F9",
  "cancellationReason": null
}
```

**Parameters:**

| Field                | Type   | Required    | Description                                                   |
| -------------------- | ------ | ----------- | ------------------------------------------------------------- |
| `appointmentId`      | string | Yes         | ID of the appointment to update                               |
| `status`             | enum   | Yes         | New status: `scheduled`, `en_route`, `collected`, `cancelled` |
| `barcodeNumber`      | string | Conditional | Required when status is `collected`                           |
| `cancellationReason` | string | Conditional | Required when status is `cancelled`                           |

**Valid Status Transitions:**

- `scheduled` → `en_route` → `collected`
- Any status → `cancelled`

**Response:**

```json
{
  "success": true,
  "appointment": {
    "id": "apt_123",
    "status": "collected",
    "appointmentDate": "2025-01-28T00:00:00.000Z",
    "patient": {
      "firstName": "Rajesh",
      "lastName": "Kumar"
    }
  },
  "labOrder": {
    "id": "order_101",
    "orderNumber": "LO-2025-001",
    "barcodeNumber": "HC-20250128-A3F9",
    "status": "collected"
  }
}
```

**Notification Behavior:**

| Status      | Notification Sent | Channel      | Content                                                |
| ----------- | ----------------- | ------------ | ------------------------------------------------------ |
| `en_route`  | Yes               | WhatsApp/SMS | "Phlebotomist is on the way" with ETA                  |
| `collected` | Yes               | WhatsApp/SMS | "Sample collected" with barcode and report timeline    |
| `cancelled` | Yes               | WhatsApp/SMS | "Appointment cancelled" with reason and rebooking info |
| `scheduled` | No                | -            | -                                                      |

**Status Codes:**

- `200` - Success
- `400` - Bad request (validation error, invalid transition, missing required fields)
- `401` - Unauthorized
- `404` - Appointment not found
- `500` - Server error

**Example Requests:**

```bash
# Mark as en route
PATCH /api/home-collection/status
Content-Type: application/json

{
  "appointmentId": "apt_123",
  "status": "en_route"
}

# Mark as collected
PATCH /api/home-collection/status
Content-Type: application/json

{
  "appointmentId": "apt_123",
  "status": "collected",
  "barcodeNumber": "HC-20250128-A3F9"
}

# Cancel appointment
PATCH /api/home-collection/status
Content-Type: application/json

{
  "appointmentId": "apt_123",
  "status": "cancelled",
  "cancellationReason": "Patient not available"
}
```

**Validates:** Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 11.2, 11.3, 11.4, 12.2, 12.3, 12.4

---

## Sample Submission

### POST /api/home-collection/samples/submit

Submit collected samples to the lab. Used by phlebotomists when returning to the facility.

**Authentication:** Required  
**Rate Limit:** 30 requests/minute (sensitive operation)

**Request Body:**

```json
{
  "labOrderIds": ["order_101", "order_102", "order_103"]
}
```

**Parameters:**

| Field         | Type     | Required | Description                                  |
| ------------- | -------- | -------- | -------------------------------------------- |
| `labOrderIds` | string[] | Yes      | Array of lab order IDs to submit (non-empty) |

**Response:**

```json
{
  "submissionId": "sub_xyz789",
  "count": 3,
  "samples": [
    {
      "orderNumber": "LO-2025-001",
      "barcodeNumber": "HC-20250128-A3F9",
      "patientName": "Rajesh Kumar",
      "tests": ["Complete Blood Count (CBC)", "Lipid Profile"]
    },
    {
      "orderNumber": "LO-2025-002",
      "barcodeNumber": "HC-20250128-B7K2",
      "patientName": "Priya Sharma",
      "tests": ["Thyroid Profile"]
    }
  ]
}
```

**Validation:**

- All lab orders must exist and belong to the tenant
- All lab orders must be for home collection
- All lab orders must have barcode numbers
- Lab orders must not have been submitted already

**Status Codes:**

- `200` - Success
- `400` - Bad request (validation error, missing barcodes, already submitted)
- `401` - Unauthorized
- `404` - Lab orders not found
- `500` - Server error

**Example Request:**

```bash
POST /api/home-collection/samples/submit
Content-Type: application/json

{
  "labOrderIds": ["order_101", "order_102"]
}
```

**Validates:** Requirements 6.1, 6.2, 6.3, 6.4, 6.5, 6.6

---

## Sample Reception

### POST /api/home-collection/samples/receive

Receive and verify samples at the lab. Used by lab staff with barcode scanning.

**Authentication:** Required  
**Rate Limit:** 30 requests/minute (sensitive operation)

**Request Body:**

```json
{
  "barcodeNumber": "HC-20250128-A3F9"
}
```

**Parameters:**

| Field           | Type   | Required | Description                             |
| --------------- | ------ | -------- | --------------------------------------- |
| `barcodeNumber` | string | Yes      | Barcode number of the sample to receive |

**Response:**

```json
{
  "success": true,
  "sample": {
    "id": "sample_456",
    "barcodeNumber": "HC-20250128-A3F9",
    "orderNumber": "LO-2025-001",
    "patientName": "Rajesh Kumar",
    "tests": ["Complete Blood Count (CBC)", "Lipid Profile"],
    "receivedAt": "2025-01-28T14:30:00.000Z",
    "status": "received"
  }
}
```

**Validation:**

- Barcode must exist in the system
- Sample must have been submitted (not pending)
- Sample must not have been received already (idempotence)

**Idempotence:**

- Scanning the same barcode multiple times returns error
- Prevents duplicate reception records
- First scan creates reception record, subsequent scans rejected

**Status Codes:**

- `200` - Success
- `400` - Bad request (barcode not found, not submitted, already received)
- `401` - Unauthorized
- `500` - Server error

**Example Request:**

```bash
POST /api/home-collection/samples/receive
Content-Type: application/json

{
  "barcodeNumber": "HC-20250128-A3F9"
}
```

**Validates:** Requirements 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 7.7, 14.3, 14.4, 14.5, 14.6

---

## Metrics & Analytics

### GET /api/home-collection/metrics

Retrieve collection efficiency metrics with filtering support. Used for performance monitoring and reporting.

**Authentication:** Required  
**Rate Limit:** 60 requests/minute  
**Cache:** 300 seconds (public, stale-while-revalidate)

**Query Parameters:**

| Parameter        | Type              | Required | Description                      |
| ---------------- | ----------------- | -------- | -------------------------------- |
| `startDate`      | string (ISO date) | Yes      | Start of date range (YYYY-MM-DD) |
| `endDate`        | string (ISO date) | Yes      | End of date range (YYYY-MM-DD)   |
| `areaCode`       | string            | No       | Filter by pincode/area code      |
| `phlebotomistId` | string            | No       | Filter by phlebotomist           |

**Response:**

```json
{
  "totalCollections": 125,
  "completedCollections": 110,
  "cancelledCollections": 15,
  "cancellationRate": 12.0,
  "averageCollectionsPerRoute": 4.5,
  "averageTimePerCollection": 35.2,
  "phlebotomistPerformance": [
    {
      "phlebotomistId": "phleb_xyz",
      "name": "Suresh Patel",
      "collectionsCompleted": 45,
      "averageTime": 32.5
    },
    {
      "phlebotomistId": "phleb_abc",
      "name": "Anjali Reddy",
      "collectionsCompleted": 38,
      "averageTime": 35.8
    }
  ],
  "statusBreakdown": {
    "scheduled": 25,
    "en_route": 5,
    "collected": 80,
    "completed": 110,
    "cancelled": 15
  },
  "areaBreakdown": [
    {
      "areaCode": "560001",
      "areaName": "MG Road, Bangalore",
      "totalCollections": 45,
      "completedCollections": 40
    },
    {
      "areaCode": "560038",
      "areaName": "Indiranagar, Bangalore",
      "totalCollections": 35,
      "completedCollections": 32
    }
  ]
}
```

**Metrics Definitions:**

| Metric                       | Description                  | Calculation                        |
| ---------------------------- | ---------------------------- | ---------------------------------- |
| `totalCollections`           | Total appointments in period | Count of all appointments          |
| `completedCollections`       | Successfully completed       | Count where status = 'completed'   |
| `cancelledCollections`       | Cancelled appointments       | Count where status = 'cancelled'   |
| `cancellationRate`           | Percentage cancelled         | (cancelled / total) × 100          |
| `averageCollectionsPerRoute` | Avg appointments per route   | Total collections / unique routes  |
| `averageTimePerCollection`   | Avg time in minutes          | Total time / completed collections |

**Status Codes:**

- `200` - Success
- `400` - Bad request (missing dates, invalid date format, start > end)
- `401` - Unauthorized
- `500` - Server error

**Example Request:**

```bash
GET /api/home-collection/metrics?startDate=2025-01-01&endDate=2025-01-31&areaCode=560001
```

**Validates:** Requirements 10.1, 10.2, 10.3, 10.4, 10.5, 10.6, 10.7

---

## Error Handling

All endpoints follow a consistent error response format:

```json
{
  "error": "Error message describing what went wrong"
}
```

For validation errors with multiple issues:

```json
{
  "error": "Validation error",
  "details": [
    {
      "field": "appointmentIds",
      "message": "appointmentIds is required and must be a non-empty array"
    },
    {
      "field": "barcodeNumber",
      "message": "Barcode number is required when status is 'collected'"
    }
  ]
}
```

**Common Error Scenarios:**

| Status Code | Scenario                 | Example                                                 |
| ----------- | ------------------------ | ------------------------------------------------------- |
| `400`       | Missing required fields  | `appointmentIds is required`                            |
| `400`       | Invalid data format      | `Invalid date format. Use ISO date string`              |
| `400`       | Business rule violation  | `Barcode number is required when status is "collected"` |
| `400`       | Invalid state transition | `Sample has already been received`                      |
| `401`       | Not authenticated        | `Unauthorized`                                          |
| `404`       | Resource not found       | `Appointment not found`                                 |
| `429`       | Rate limit exceeded      | `Too many requests`                                     |
| `500`       | Server error             | `Internal server error`                                 |

---

## Rate Limits

Rate limits are applied per endpoint to ensure system stability:

| Endpoint                  | Rate Limit | Category  |
| ------------------------- | ---------- | --------- |
| GET /appointments         | 60 req/min | General   |
| POST /assign-phlebotomist | 30 req/min | Sensitive |
| POST /routes              | 30 req/min | Sensitive |
| PATCH /status             | 30 req/min | Sensitive |
| POST /samples/submit      | 30 req/min | Sensitive |
| POST /samples/receive     | 30 req/min | Sensitive |
| GET /metrics              | 60 req/min | General   |

**Rate Limit Headers:**

```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1706457600
```

**Rate Limit Exceeded Response:**

```json
{
  "error": "Rate limit exceeded. Please try again later."
}
```

Status Code: `429 Too Many Requests`

---

## Authentication

All endpoints require authentication via session token in the Authorization header:

```
Authorization: Bearer <session_token>
```

**Unauthorized Response:**

```
Unauthorized
```

Status Code: `401 Unauthorized`

---

## Multi-Tenancy

All operations are automatically scoped to the authenticated user's tenant. The `tenantId` is extracted from the user session and applied to all database queries.

**Tenant Isolation:**

- Users can only access data from their own tenant
- Cross-tenant access is prevented at the service layer
- All database queries include `tenantId` filter

---

## India-Specific Features

### Address Format

- Full address with landmark support
- 6-digit pincode (Indian postal code format)
- Area name for geographic grouping

### Navigation

- Google Maps integration (most widely used in India)
- Navigation URLs open directly in Google Maps app
- Works on both Android (85%+ market share) and iOS

### Notifications

- WhatsApp-first approach (90%+ smartphone penetration)
- SMS fallback for users without WhatsApp consent
- Bilingual support (English and Hindi)
- Indian date format (DD/MM/YYYY) in notifications

### Currency

- All fees in Indian Rupees (₹)
- Typical home collection fee: ₹50-₹200

---

## Best Practices

### Pagination

- Use `page` and `pageSize` parameters for large datasets
- Default page size is 50, maximum is 100
- Always check `totalPages` to determine if more data exists

### Date Filtering

- Use ISO date format (YYYY-MM-DD) for all date parameters
- Single date filter takes precedence over date range
- Validate that `startDate` ≤ `endDate`

### Status Updates

- Always provide required fields based on status
- Handle notification failures gracefully (they don't fail the operation)
- Check valid state transitions before updating

### Barcode Handling

- Generate unique barcodes for all home collection orders
- Format: `HC-{timestamp}-{random}` (e.g., HC-20250128-A3F9)
- Validate barcode before submission and reception

### Error Handling

- Always check response status code
- Parse error details for validation errors
- Implement retry logic for 500 errors
- Respect rate limits (check 429 responses)

---

## Changelog

### Version 1.0.0 (January 2025)

- Initial release
- All core endpoints implemented
- WhatsApp notification integration
- Metrics and analytics support
- India-specific features (Google Maps, pincode, WhatsApp)

---

## Support

For API support or questions:

- Documentation: `/documentation/home-collection/`
- Technical Support: Contact your system administrator
- Bug Reports: Use the issue tracking system

---

## Related Documentation

- [Home Collection User Guide](./front-desk-guide.md)
- [Phlebotomist Mobile Guide](./phlebotomist-guide.md)
- [Lab Staff Guide](./lab-staff-guide.md)
- [Manager Guide](./manager-guide.md)
- [Requirements Document](../../.kiro/specs/home-collection-management/requirements.md)
- [Design Document](../../.kiro/specs/home-collection-management/design.md)
