/**
 * New Patient Registration Page
 * Location: apps/hospital/app/dashboard/patients/new/page.tsx
 *
 * Server component that renders the multi-step patient registration wizard.
 *
 * @route /dashboard/patients/new
 * @access Requires authentication and patient:create permission
 */

import { PatientRegistrationForm } from "@/components/patients/patient-registration-form";

export const metadata = {
  title: "Register Patient | Hospital Portal",
  description: "Register a new patient",
};

/**
 * New patient page — renders the registration wizard
 *
 * @returns Server-rendered page with registration form
 */
export default function NewPatientPage() {
  return (
    <div className="container py-6">
      <PatientRegistrationForm />
    </div>
  );
}
