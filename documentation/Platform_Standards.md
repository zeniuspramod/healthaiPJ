# HealthAI Platform Standards & Architecture Guide

**Status:** Active / Living Document  
**Purpose:** To serve as the single source of truth for architectural standards, preventing drift and ensuring consistency across all portals and services.

> [!IMPORTANT]
> **CRITICAL RULE:** Do NOT assume things. If a requirement is unclear or a pattern is ambiguous, **ASK FOR CLARIFICATION**. Assumptions lead to technical debt.

---

## 1. High-Level Architecture

The HealthAI Platform is a **Multi-Portal, Multi-Database SaaS solution**. It is NOT a monolith, nor is it a simple microservices app. It is a **Distributed Monolith** sharing a core set of typed packages.

### 1.1 The 4 Portals (Next.js Apps)

All portals are located in `apps/`.

#### Super Admin (`apps/super-admin`)
*   **Audience:** Platform Owners (Zenius Team).
*   **Function:** Tenant onboarding, global config, billing, master data management.
*   **Database:** Directly connects to **Management Database**.
*   **Auth:** Uses `AuthIdentity` (Role: `super_admin`).

#### Tenant Portal (`apps/tenant`)
*   **Audience:** Hospital Administrators, Doctors, Staff.
*   **Function:** EMR, Patient Management, Appointments.
*   **Database:** Connects to **Tenant Database** (Shared or Isolated).
*   **Auth:** Uses `AuthIdentity` (Role: `admin`, `doctor`, etc.).

#### Patient Portal (`apps/patient`)
*   **Audience:** Patients.
*   **Function:** Book appointments, view records, telemedicine.
*   **Database:** Connects to **Tenant Database** (resolved via Subdomain).
*   **Auth:** Uses `AuthIdentity` (Role: `patient`).

#### Diagnostic Center (`apps/diagnostic-center`)
*   **Audience:** Lab Technicians, Pathologists.
*   **Function:** LIMS (Laboratory Information Management System).
*   **Database:** Connects to **Diagnostic Database** (Specialized Schema).
*   **Auth:** Uses `AuthIdentity` (Role: `staff`, `pathologist`).

### 1.2 The 2 Database Schemas

All schemas are in `packages/database/prisma/`.

#### Management Schema (`prisma/management/schema.prisma`)
*   **Scope:** Global. Control Plane.
*   **Key Models:** `Tenant`, `Subscription`, `AuthIdentity` (Source of Truth), `SuperAdmin` (Profile).
*   **Client:** `managementDb` export.

#### Application Schema (`prisma/application/schema.prisma`)
*   **Scope:** Tenant-Specific (Hospital/Clinic).
*   **Key Models:** `Patient`, `Doctor`, `Appointment`, `User` (Profile ONLY).
*   **Client:** Dynamic `getTenantContext(tenantId)`.

#### Diagnostic Schema (`prisma/diagnostic/schema.prisma`)
*   **Scope:** Diagnostic Tenant-Specific.
*   **Key Models:** `LabOrder`, `TestResult`, `User` (Profile with `staffType`).
*   **Client:** Dynamic `getDiagnosticTenantContext(tenantId)`.

---

## 2. Shared Packages (`packages/`)

Code reuse is strictly enforced via these packages. Ad-hoc utility copying is **forbidden**.

### 2.1 `@healthai/database`
*   **Purpose:** Prisma Clients, Database Connections, Factory Functions.
*   **Exports:** `managementDb`, `getTenantContext`, `getDiagnosticTenantContext`.
*   **Rule:** **NEVER** instantiate `PrismaClient` directly in apps. **ALWAYS** use the factory functions to ensure connection pooling and isolation.

### 2.2 `@healthai/services`
*   **Purpose:** Business Logic, Cross-Cutting concerns.
*   **Key Services:**
    *   `UserResolverService`: Handles Authentication & Session logic.
    *   `TenantService`: Handles Tenant Provisioning.
    *   `CommunicationService`: Email/SMS (Resend/Twilio).
*   **Rule:** Apps should call **Services**, not heavy raw DB queries (where possible).

### 2.3 `@healthai/ui`
*   **Purpose:** Shared React Components (Design System).
*   **Stack:** Tailwind CSS + Radix UI / Shadcn.
*   **Rule:** All UI components (Inputs, Buttons, Modals) **MUST** come from here.

### 2.4 `@healthai/integrations`
*   **Purpose:** Shared Integration Logic (e.g., LIMS device drivers, External API connectors).
*   **Scope:** Drivers and Adapters used by Diagnostic Center and Super Admin.

---

## 3. Critical Architectural Patterns

### 3.1 Authentication: "Zero Legacy" Identity
*   **Principle:** Authentication is Centralized. Profiles are Distributed.
*   **The `AuthIdentity` Table:** Located in **Management DB**.
    *   **Stores:** `email`, `passwordHash`, `mfaSecret`, `tenantId`, `portal`.
*   **Rule:** This is the **ONLY** place passwords are stored.
*   **No Lazy Lookup:** We do **NOT** search tenant DBs for users at login.
*   **No Lazy Lookup:** We do **NOT** search tenant DBs for users at login.
*   **Strict Transaction:** Creating a user requires writing to `AuthIdentity` **AND** the Target Profile table in a single logical transaction (or strict rollback).
*   **Database Schema Rule:** `User`, `SuperAdmin`, and `Doctor` models must **NOT** contain a `password` field. All password storage is exclusively in `AuthIdentity`.

### 3.2 Multi-Tenancy: "Identity is King"
*   **Resolution:** Identity determines the Tenant. We do **NOT** rely on Subdomain for Authentication.
    *   Once logged in, `AuthIdentity.tenantId` tells us exactly which tenant and database to connect to.
*   **Isolation:**
    *   **Shared DB:** `tenantId` column is **mandatory** on every query.
    *   **Isolated DB:** `databaseUrl` is dynamically resolved from `TenantConfig`.
*   **Rule:** Never query the Application/Diagnostic DB without a valid `tenantId` context from the Identity.

### 3.3 Authorization: "RBAC + Context"
*   **Roles:** Stored in `AuthIdentity` for initial routing. Detailed permissions are checked against the Profile in the Tenant DB.
*   **Scope:** A doctor in Tenant A has **NO** access to Tenant B.

---

## 4. Development Standards & Naming Conventions

### 4.1 Naming Conventions
*   **Database Models (Prisma):** `PascalCase` (e.g., `AuthIdentity`, `OrganizationType`).
*   **Database Tables (SQL):** `snake_case` (e.g., `auth_identities`, `organization_types`).
    *   **Note:** Always use `@@map("table_name")` in Prisma to enforce this.
*   **Database Fields:** `camelCase` (e.g., `firstName`, `createdAt`).
*   **Files:** `kebab-case` (e.g., `user-service.ts`, `platform-standards.md`).
*   **Classes:** `PascalCase` (e.g., `UserService`, `AuthIdentity`).
*   **Variables/Functions:** `camelCase` (e.g., `getUser`, `isValid`).

### 4.2 Frontend (Next.js)
*   **Routing:** App Router (`app/`).
*   **Fetching:** Server Actions or API Routes.
*   **State:** Server Components by default. Use `use client` only for interactivity.
*   **Routing:** App Router (`app/`).
*   **Fetching:** Server Actions or API Routes.
*   **State:** Server Components by default. Use `use client` only for interactivity.
*   **Client Components:** Any component using `useSearchParams` must be wrapped in a `<Suspense>` boundary to prevent build failures.
*   **Forms:** use `react-hook-form` + `zod`.

### 4.3 Backend (Node/TS)
*   **Validation:** All inputs must be validated with `zod`.
*   **Errors:** Throw typed errors (e.g., `AuthenticationError`).
*   **Logging:** Use structured logging (standard formatting).

---

## 5. Drift Prevention Checklist

Before merging any PR, ask:

*   [ ] Did I create a new UI component instead of using `@healthai/ui`? -> **Don't.**
*   [ ] Did I write a raw Prisma query in a UI component? -> **Move to Service.**
*   [ ] Did I add a column to User in App/Diag schema that belongs in `AuthIdentity`? -> **Stop.**
*   [ ] Did I add a column to User in App/Diag schema that belongs in `AuthIdentity`? -> **Stop.**
*   [ ] Did I assume all tenants share one DB? -> **Fix for Isolation.**

---

## 6. AI Agent Prompting Guide

When working with AI coding assistants, copy and paste this section to ensure they adhere to platform standards.

### System Prompt / Context for AI

```markdown
**You are working on the HealthAI Platform.**

**Code Standards:**
1.  **Strict TypeScript:** No `any`. Use strict interfaces for all API payloads and responses.
2.  **Zero Legacy Identity:** Passwords live ONLY in the `AuthIdentity` table (Management DB). Do not ever read/write `password` to `User` or `SuperAdmin` models.
3.  **Service Layer:** Business logic goes in `packages/services`. Do not write raw Prisma queries in Next.js API routes or Components.
4.  **Zod Validation:** All API endpoints must validate inputs using Zod.
5.  **Build Verification:** After generating code, ALWAYS expect to run `npm run build` to verify type safety.
6.  **Next.js Rules:** Wrap `useSearchParams` in `<Suspense>`. Use `next/image` only with explicit domain config.

**Architecture:**
-   **Super Admin:** `apps/super-admin` (Management DB)
-   **Tenant App:** `apps/tenant` (Hybrid: Shared Tenant DB OR Isolated DB)
-   **Diagnostic:** `apps/diagnostic-center` (Diagnostic DB)
-   **HealthAI Portal:** `apps/healthai` (Centralized Auth & Marketing)

**Current Task:**
[Insert your specific task here]
```
