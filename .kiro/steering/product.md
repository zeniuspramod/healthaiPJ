# Product Overview

HealthAI is a multi-tenant SaaS hospital management platform designed to digitize healthcare operations across multiple hospitals and diagnostic centers.

## Core Applications

**Super Admin Portal** - Platform management console for tenant onboarding, billing, and global configuration. Used by the Zenius team to manage the entire platform.

**Tenant Portal** - Primary operational interface for hospital administrators, doctors, and staff. Handles EMR, patient management, appointments, and clinical workflows (triage, inpatient, outpatient).

**Patient Portal** - Client-facing application where patients book appointments, view medical records, and access telemedicine services.

**Diagnostic Center** - Laboratory Information Management System (LIMS) for lab technicians and pathologists to manage lab orders, test results, and sample collection.

## Multi-Tenancy Model

The platform supports two deployment models per tenant:

- **Shared Database**: Multiple tenants share a single PostgreSQL instance with application-level isolation via `tenantId` filtering. Cost-effective for small to medium clinics.

- **Isolated Database**: Dedicated PostgreSQL instance per tenant for large hospitals with strict compliance requirements (HIPAA/GDPR) or data residency needs.

## Key Features

- Subdomain-based routing (e.g., `hospital-a.healthai.com`)
- Centralized authentication with distributed profiles
- Role-based access control (RBAC)
- Audit logging and compliance tracking
- Real-time communication via WebSockets
- Integration with third-party services (Twilio, Razorpay, etc.)
