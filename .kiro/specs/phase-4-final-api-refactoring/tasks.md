# Implementation Plan: Phase 4 Final API Refactoring

## Overview

This implementation plan completes the API refactoring initiative by refactoring the remaining ~32 APIs across 9 domains. Building on the proven patterns from Phases 1-3 (54 APIs refactored plus connection management), Phase 4 follows the same safety-first protocol: no behavior changes, strict API contract preservation, manual testing with the 10-step approval workflow, 100% template compliance, and proper connection management.

Each API follows the 10-step approval workflow with manual testing. The plan proceeds domain by domain with checkpoints for validation before moving forward.

Upon completion, approximately 95% of the application's APIs will use the service layer pattern.

## Tasks

### Domain 1: Analytics & Reporting (2 APIs)

- [ ] 1. Refactor GET /api/analytics
  - [ ] 1.1 Analyze current implementation and document behavior
    - Review existing API route code
    - Document all query parameters and their behaviors
    - Document response schema and status codes
    - Identify all database queries to extract
    - _Requirements: 1.1, 10.1, 10.2, 12.1_
  - [ ] 1.2 Discuss with user and get approval
    - Present API to be refactored: GET /api/analytics
    - Describe changes: Replace raw DB queries with AnalyticsService.getAnalytics
    - Identify impacted pages: Analytics dashboard, reports
    - **CRITICAL: STOP and wait for explicit user approval before proceeding to 1.3**
    - **DO NOT proceed to implementation without user saying "yes" or "proceed"**
    - _Requirements: 15.2_
