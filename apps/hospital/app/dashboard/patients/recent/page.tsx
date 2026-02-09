/**
 * Recent Patients Page
 * Location: apps/hospital/app/dashboard/patients/recent/page.tsx
 *
 * Server component that renders recently updated patients,
 * sorted by updatedAt descending. Reuses the PatientList component
 * with pre-configured sorting.
 *
 * @route /dashboard/patients/recent
 * @access Requires authentication and patient:read permission
 */

import { Suspense } from "react";
import {
  RecentPatients,
  RecentPatientsSkeleton,
} from "@/components/patients/recent-patients";

export const metadata = {
  title: "Recent Patients | Hospital Portal",
  description: "Recently viewed and updated patients",
};

/**
 * Recent patients page — shows patients sorted by last update
 *
 * @returns Server-rendered page with Suspense fallback
 */
export default function RecentPatientsPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<RecentPatientsSkeleton />}>
        <RecentPatients />
      </Suspense>
    </div>
  );
}
