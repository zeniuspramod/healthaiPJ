/**
 * OPD Appointments Page
 * Location: apps/hospital/app/dashboard/opd/appointments/page.tsx
 *
 * Renders the appointment check-in form within the OPD module context.
 *
 * @route /dashboard/opd/appointments
 * @access Requires authentication and appointment:create permission
 */

import { Suspense } from "react";
import { AppointmentCheckInForm } from "@/components/appointments/check-in-form";

export const metadata = {
  title: "Appointments | OPD",
  description: "OPD appointment check-in and scheduling",
};

/**
 * OPD appointments page — renders the check-in form
 *
 * @returns Server-rendered page with check-in form
 */
export default function OPDAppointmentsPage() {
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
