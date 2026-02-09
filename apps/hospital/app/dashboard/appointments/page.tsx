/**
 * Appointment Check-In Page
 * Location: apps/hospital/app/dashboard/appointments/page.tsx
 *
 * Server component that renders the appointment check-in form
 * with Suspense boundary for client-side data fetching.
 *
 * @route /dashboard/appointments
 * @access Requires authentication and appointment:create permission
 */

import { Suspense } from "react";
import { AppointmentCheckInForm } from "@/components/appointments/check-in-form";

export const metadata = {
  title: "Appointments | Hospital Portal",
  description: "Patient check-in and appointment management",
};

/**
 * Appointments page — renders the check-in form
 *
 * @returns Server-rendered page with Suspense fallback
 */
export default function AppointmentsPage() {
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
