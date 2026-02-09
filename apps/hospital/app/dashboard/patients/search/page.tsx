/**
 * Patient Advanced Search Page
 * Location: apps/hospital/app/dashboard/patients/search/page.tsx
 *
 * Server component that renders the advanced patient search interface
 * with multiple search criteria (phone, Aadhaar, registration number).
 *
 * @route /dashboard/patients/search
 * @access Requires authentication and patient:read permission
 */

import { Suspense } from "react";
import {
  PatientAdvancedSearch,
  PatientSearchSkeleton,
} from "@/components/patients/patient-advanced-search";

export const metadata = {
  title: "Search Patients | Hospital Portal",
  description:
    "Advanced patient search by phone, Aadhaar, or registration number",
};

/**
 * Search page — renders the advanced search form with results
 *
 * @returns Server-rendered page with Suspense fallback
 */
export default function PatientSearchPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<PatientSearchSkeleton />}>
        <PatientAdvancedSearch />
      </Suspense>
    </div>
  );
}
