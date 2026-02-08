/**
 * OPD Appointments Page
 * Location: apps/hospital/app/dashboard/opd/appointments/page.tsx
 *
 * Server component page that renders the OPD scheduling calendar,
 * slot picker, and appointment check-in form. Interactive content
 * is delegated to the AppointmentsPageContent client component
 * wrapped in a Suspense boundary.
 *
 * @route /dashboard/opd/appointments
 * @access Requires authentication and appointment:create permission
 */

import { Suspense } from "react";
import { AppointmentsPageContent } from "@/components/opd/scheduling/appointments-page-content";

export const metadata = {
  title: "Appointments | OPD",
  description:
    "OPD appointment scheduling, calendar view, and patient check-in",
};

/**
 * OPD appointments page — scheduling calendar and check-in
 *
 * Renders the full appointments interface with tabbed navigation
 * between the scheduling calendar and the patient check-in form.
 * All interactive state is managed by the client component.
 *
 * @returns Server-rendered page with Suspense-wrapped client content
 */
export default function OPDAppointmentsPage(): React.ReactNode {
  return (
    <div className="container py-6">
      <Suspense fallback={<PageSkeleton />}>
        <AppointmentsPageContent />
      </Suspense>
    </div>
  );
}

/**
 * Loading skeleton for the appointments page
 *
 * Displays placeholder blocks while the client component loads.
 *
 * @component
 */
function PageSkeleton(): React.ReactNode {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="h-8 w-56 animate-pulse bg-muted rounded" />
        <div className="h-4 w-80 animate-pulse bg-muted rounded" />
      </div>
      <div className="h-10 w-64 animate-pulse bg-muted rounded-lg" />
      <div className="h-64 animate-pulse bg-muted rounded-lg" />
    </div>
  );
}
