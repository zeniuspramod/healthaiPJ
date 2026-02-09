/**
 * Patients List Page
 * Location: apps/hospital/app/dashboard/patients/page.tsx
 *
 * Server component that renders the patient list with Suspense boundary.
 *
 * @route /dashboard/patients
 * @access Requires authentication and patient:read permission
 */

import { Suspense } from "react";
import {
  PatientList,
  PatientListSkeleton,
} from "@/components/patients/patient-list";

export const metadata = {
  title: "Patients | Hospital Portal",
  description: "Manage hospital patients",
};

/**
 * Patients page — renders the searchable, filterable patient list
 *
 * @returns Server-rendered page with Suspense fallback
 */
export default function PatientsPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<PatientListSkeleton />}>
        <PatientList />
      </Suspense>
    </div>
  );
}
