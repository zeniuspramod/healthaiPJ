# Lab Test Order Button Fix - Requirements

## Overview

The "Order Lab Test" button in the Laboratory & Diagnostics page of the tenant portal is non-functional. When clicked, nothing happens because the Dialog component that should display the order form is missing from the JSX render.

## Problem Statement

- **Current State**: The button at line 270-274 in `apps/tenant/app/dashboard/laboratory/page.tsx` sets `isOrderDialogOpen` to true, but there is no corresponding Dialog component in the JSX to display
- **Impact**: Users cannot create new lab orders from the main Laboratory page
- **Root Cause**: The Dialog JSX component was either never implemented or was removed during refactoring

## User Stories

### 1. As a healthcare provider, I want to order lab tests from the Laboratory page

**Acceptance Criteria:**

- 1.1 When I click the "Order Lab Test" button, a dialog opens
- 1.2 The dialog displays a form to create a new lab order
- 1.3 I can select a patient from the available patients
- 1.4 I can select one or more tests from the available lab tests
- 1.5 I can set the priority (routine, urgent, stat)
- 1.6 I can add clinical notes
- 1.7 When I submit the form, a new lab order is created
- 1.8 After successful creation, the dialog closes and the orders list refreshes
- 1.9 If there are validation errors, I see appropriate error messages

### 2. As a healthcare provider, I want to search and filter tests when creating an order

**Acceptance Criteria:**

- 2.1 The dialog includes a search field to filter available tests
- 2.2 I can see test details including code, category, price, and turnaround time
- 2.3 Selected tests are visually indicated
- 2.4 I can see a count of how many tests I've selected

### 3. As a healthcare provider, I want immediate feedback on order creation

**Acceptance Criteria:**

- 3.1 The submit button is disabled until required fields are filled
- 3.2 I see a loading state while the order is being created
- 3.3 On success, I see the new order in the orders list
- 3.4 On error, I see a clear error message

## Technical Context

### Existing Code

- **Page**: `apps/tenant/app/dashboard/laboratory/page.tsx`
- **State Management**: Already implemented (`isOrderDialogOpen`, `newOrder`, `patients`, `labTests`)
- **API Handlers**: Already implemented (`handleCreateOrder`, `toggleTestSelection`)
- **Imports**: Dialog components already imported from `@healthai/ui`

### Available Components

- `LabOrderManager` component exists at `apps/tenant/components/laboratory/order-manager.tsx` with a complete dialog implementation
- This component can serve as a reference or be refactored for reuse

## Constraints

- Must use existing state management and API handlers
- Must maintain consistency with the existing UI design
- Must not break existing functionality in other tabs
- Should follow the existing patterns in the codebase

## Out of Scope

- Modifying the API endpoints
- Changing the data structure of lab orders
- Adding new features beyond fixing the button functionality
- Refactoring the entire laboratory page

## Success Metrics

- The "Order Lab Test" button opens a functional dialog
- Users can successfully create lab orders
- No regression in existing laboratory page functionality
