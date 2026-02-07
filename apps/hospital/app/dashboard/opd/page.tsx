/**
 * OPD Queue Page
 * Location: apps/hospital/app/dashboard/opd/page.tsx
 *
 * Landing page for the OPD module showing the real-time queue dashboard
 * with status lanes, summary stats, and filters. The patient check-in
 * form is accessible via a dialog triggered from the dashboard.
 *
 * @route /dashboard/opd
 * @access Requires authentication and opd:read permission
 */

import { Suspense } from "react";
import { QueuePageContent } from "./queue-page-content";

export const metadata = {
  title: "Today's Queue | OPD",
  description: "OPD queue management and patient check-in",
};

/**
 * OPD landing page — real-time queue dashboard with check-in dialog
 *
 * @returns Server-rendered OPD queue page with client-side dashboard
 */
export default function OPDPage() {
  return (
    <div className="container py-6">
      <Suspense
        fallback={<div className="h-96 animate-pulse bg-muted rounded-lg" />}
      >
        <QueuePageContent />
      </Suspense>
    </div>
  );
}
