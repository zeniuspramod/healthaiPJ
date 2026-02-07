/**
 * Patient Detail Page
 * Location: apps/hospital/app/dashboard/patients/[id]/page.tsx
 *
 * Client component that loads and displays patient details by ID.
 * Uses the PatientDetails orchestrator component.
 *
 * @route /dashboard/patients/:id
 * @access Requires authentication and patient:read permission
 */

"use client";

import { use } from "react";
import { PatientDetails } from "@/components/patients/patient-details";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Patient detail page — renders demographics, completeness, and actions
 *
 * @param props - Route params containing patient ID
 * @returns Client-rendered patient details view
 */
export default function PatientDetailPage({ params }: PageProps) {
  const { id } = use(params);

  return (
    <div className="container py-6">
      <PatientDetails patientId={id} />
    </div>
  );
}
