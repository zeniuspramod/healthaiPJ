# Fix Appointment Scheduling Module - Requirements

## Overview

The appointment scheduling module in the tenant portal has field name mismatches between the frontend form and backend API validation, preventing appointments from being created successfully.

## Problem Statement

Users cannot create appointments because:

1. Form field names don't match API validation schema field names
2. Form type values don't match schema enum values
3. This causes validation errors when submitting the appointment form

## User Stories

### 1. As a receptionist, I want to schedule patient appointments successfully

**Acceptance Criteria:**

- 1.1 When I fill out the appointment form with valid data, the appointment is created
- 1.2 When I select a patient, doctor, date/time, and reason, the form submits without validation errors
- 1.3 When the appointment is created, I see a success message
- 1.4 When the appointment is created, it appears in the appointments list

### 2. As a receptionist, I want clear validation messages when form data is invalid

**Acceptance Criteria:**

- 2.1 When required fields are missing, I see specific error messages for each field
- 2.2 When I select an invalid date (past date), I see an appropriate error message
- 2.3 When there's a scheduling conflict, I see details about the conflicting appointment

### 3. As a receptionist, I want to schedule different types of appointments

**Acceptance Criteria:**

- 3.1 When I select "In-Person" type, the appointment is created as a consultation
- 3.2 When I select "Telehealth" type, the appointment is created with telehealth session
- 3.3 When I select "Follow-up" type, the appointment is created as a follow-up
- 3.4 When I select "Emergency" type, the appointment is created with appropriate priority

## Current Issues

### Field Name Mismatches

| Form Field      | Schema Field      | Status      |
| --------------- | ----------------- | ----------- |
| `scheduledDate` | `appointmentDate` | ❌ Mismatch |
| `reason`        | `reasonForVisit`  | ❌ Mismatch |
| `type` values   | Schema enum       | ❌ Mismatch |

### Type Value Mismatches

| Form Value   | Schema Value   | Status      |
| ------------ | -------------- | ----------- |
| `in-person`  | `consultation` | ❌ Mismatch |
| `telehealth` | `telehealth`   | ✅ Match    |
| `follow-up`  | `follow-up`    | ✅ Match    |
| `emergency`  | Not in schema  | ❌ Missing  |

## Technical Requirements

### 1. Field Name Alignment

- Update form to use `appointmentDate` instead of `scheduledDate`
- Update form to use `reasonForVisit` instead of `reason`
- OR update validation schema to accept both field names

### 2. Type Value Alignment

- Map form type values to schema enum values
- Add missing type values to schema if needed
- Ensure consistent type handling across frontend and backend

### 3. Validation Schema Updates

- Ensure schema accepts all valid appointment types
- Add proper error messages for validation failures
- Support optional fields (notes, lab tests, etc.)

## Out of Scope

- Changing the overall appointment scheduling UI/UX
- Adding new appointment features
- Modifying appointment conflict detection logic
- Changing database schema

## Success Criteria

- ✅ Appointments can be created successfully through the form
- ✅ All form fields map correctly to API schema fields
- ✅ All appointment types work correctly
- ✅ Validation errors are clear and actionable
- ✅ Existing appointments are not affected
