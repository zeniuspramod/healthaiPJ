# Patient Portal Code Review

## Overview
The Patient Portal allows patients to view their records, appointments, and billing.

## Code Duplication
- **UI Components**: Contains 18 files in `components/ui`, a subset of the components found in other portals. This fragmentation makes global theme updates difficult.

## Incomplete Work & TODOs
- **Billing**: `app/dashboard/billing/page.tsx` has `TODO`s for implementing "invoice details modal" and "payment flow". This is a critical missing feature.
- **Integrations**: Telehealth and payment integrations appear to be in early stages or partially mocked.

## Inconsistencies
- **Styling**: Verify if the `globals.css` theme variables match the branding of the other portals. Separate stylesheets lead to brand drift.

## Recommendations
1.  **Centralize Theme**: Use a single source of truth for Tailwind config and CSS variables to ensure brand consistency.
2.  **Implement Payments**: Prioritize the implementation of the payment gateway integration.
3.  **Telehealth**: Ensure the Daily.co integration shares logic/hooks with the Tenant portal if applicable (e.g., a shared `useTelehealth` hook).
