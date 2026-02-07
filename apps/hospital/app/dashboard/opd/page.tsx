/**
 * OPD Queue Page
 * Location: apps/hospital/app/dashboard/opd/page.tsx
 *
 * Landing page for the OPD module showing today's queue overview.
 * Links to appointments, walk-ins, consultations, prescriptions, follow-ups.
 *
 * @route /dashboard/opd
 * @access Requires authentication and opd:read permission
 */

import { Suspense } from "react";
import { AppointmentCheckInForm } from "@/components/appointments/check-in-form";

export const metadata = {
  title: "Today's Queue | OPD",
  description: "OPD queue management and patient check-in",
};

/**
 * OPD landing page — shows today's queue with check-in form
 *
 * @returns Server-rendered OPD queue page
 */
export default function OPDPage() {
  return (
    <div className="container py-6 max-w-2xl">
      <Suspense
        fallback={<div className="h-96 animate-pulse bg-muted rounded-lg" />}
      >
        <AppointmentCheckInForm />
      </Suspense>
    </div>
  );
}
