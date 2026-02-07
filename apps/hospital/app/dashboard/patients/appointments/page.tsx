/**
 * Patient Appointments Page
 * Location: apps/hospital/app/dashboard/patients/appointments/page.tsx
 *
 * Server component that renders a list of recent appointments
 * across all patients. Provides quick access to appointment details
 * and patient records from the patients module context.
 *
 * @route /dashboard/patients/appointments
 * @access Requires authentication and appointment:read permission
 */

import { Suspense } from "react";
import {
  PatientAppointmentsList,
  PatientAppointmentsSkeleton,
} from "@/components/patients/patient-appointments-list";

export const metadata = {
  title: "Patient Appointments | Hospital Portal",
  description: "View and manage patient appointments",
};

/**
 * Patient appointments page — lists appointments with patient context
 *
 * @returns Server-rendered page with Suspense fallback
 */
export default function PatientAppointmentsPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<PatientAppointmentsSkeleton />}>
        <PatientAppointmentsList />
      </Suspense>
    </div>
  );
}
