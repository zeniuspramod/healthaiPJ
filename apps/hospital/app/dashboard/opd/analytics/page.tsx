/**
 * OPD Analytics Page
 * Location: apps/hospital/app/dashboard/opd/analytics/page.tsx
 *
 * Server component page that renders the OPD analytics dashboard.
 * Wraps the client-side AnalyticsDashboard component.
 *
 * @route /dashboard/opd/analytics
 * @access Requires authentication
 *
 * Requirements: 11.1, 11.2, 11.3
 */

import { Suspense } from "react";
import { AnalyticsDashboard } from "@/components/opd/analytics/analytics-dashboard";

// =============================================================================
// METADATA
// =============================================================================

/** Page metadata for Next.js */
export const metadata = {
  title: "OPD Analytics | Hospital Portal",
  description:
    "View OPD performance metrics, patient volume trends, and provider utilization.",
};

// =============================================================================
// PAGE COMPONENT
// =============================================================================

/**
 * OPD Analytics page — renders the analytics dashboard
 *
 * @returns Server-rendered page with Suspense-wrapped analytics dashboard
 *
 * @example
 * Navigate to /dashboard/opd/analytics
 */
export default function OpdAnalyticsPage(): React.ReactNode {
  return (
    <div className="container mx-auto space-y-6 p-6">
      <Suspense
        fallback={
          <p className="text-sm text-muted-foreground">Loading analytics…</p>
        }
      >
        <AnalyticsDashboard />
      </Suspense>
    </div>
  );
}
