/**
 * Patient Registration Page
 * Location: apps/hospital/app/dashboard/patients/register/page.tsx
 *
 * Server component that renders the multi-step patient registration wizard.
 * This is the context sidebar entry point — same form as /patients/new.
 *
 * @route /dashboard/patients/register
 * @access Requires authentication and patient:create permission
 */

import { PatientRegistrationForm } from "@/components/patients/patient-registration-form";

export const metadata = {
  title: "Register Patient | Hospital Portal",
  description: "Register a new patient",
};

/**
 * Registration page — renders the multi-step registration wizard
 *
 * @returns Server-rendered page with registration form
 */
export default function RegisterPatientPage() {
  return (
    <div className="container py-6">
      <PatientRegistrationForm />
    </div>
  );
}
