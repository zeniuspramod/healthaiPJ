# Tasks.md Update Summary

## Changes Required

All tasks need to follow the CRITICAL-TASK-RULES by adding a "Discuss with user and get approval" subtask after EVERY analysis subtask.

## Pattern to Follow

For EVERY API refactoring task:

```
- [ ] X. Refactor [API_ENDPOINT]
  - [ ] X.1 Analyze current implementation and document behavior
    - [Analysis details]
    - _Requirements: ..._

  - [ ] X.2 Discuss with user and get approval
    - Present API to be refactored: [API_ENDPOINT]
    - Describe changes: [WHAT_WILL_CHANGE]
    - Identify impacted pages: [PAGES]
    - **CRITICAL: STOP and wait for explicit user approval before proceeding to X.3**
    - **DO NOT proceed to implementation without user saying "yes" or "proceed"**
    - _Requirements: 9.2, 10.2_

  - [ ] X.3 Create [ServiceName].[methodName]() method
    - [Service method details]
    - **MUST follow service-template.ts structure**
    - **Include JSDoc comments as per template**
    - _Requirements: ..._

  - [ ] X.4 Update API route to use service method
    - [API route details]
    - **MUST follow api-template.ts structure exactly**
    - **Include all 5 sections: Type Definitions, Handler Function with 5 steps, Exports**
    - **Use proper JSDoc comments as per template**
    - **Use NextResponse.json() with proper error objects**
    - _Requirements: ..._

  - [ ] X.5 Provide manual testing instructions and wait for approval
    - [Testing details]
    - _Requirements: 9.2, 10.1_
```

## Tasks That Need Updates

### Task 4 - ✅ DONE

Already updated with approval step

### Task 5 - NEEDS UPDATE

Add subtask 5.2 "Discuss with user and get approval" after 5.1

### Tasks 7, 8, 10 (Patient Management) - NEED UPDATE

Each needs approval step after analysis

### Task 9 (Verify POST /api/patients) - NEEDS UPDATE

Add approval step after 9.1

### Tasks 13, 14, 15, 16, 17 (Imaging Orders) - NEED UPDATE

Each needs approval step after analysis

### Tasks 19, 21, 22, 23 (Appointments) - NEED UPDATE

Each needs approval step after analysis

### Task 20 (Verify POST /api/appointments) - NEEDS UPDATE

Add approval step after 20.1

## Template Compliance Additions

All "Create service method" subtasks need:

- **MUST follow service-template.ts structure**
- **Include JSDoc comments as per template**

All "Update API route" subtasks need:

- **MUST follow api-template.ts structure exactly**
- **Include all 5 sections: Type Definitions, Handler Function with 5 steps, Exports**
- **Use proper JSDoc comments as per template**
- **Use NextResponse.json() with proper error objects**

## Status

- Tasks 1, 2, 3, 4: ✅ Already have approval steps
- Tasks 5-25: ❌ Need approval steps added
