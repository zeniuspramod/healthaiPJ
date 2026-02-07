/**
 * Patient Edit Page
 * Location: apps/hospital/app/dashboard/patients/[id]/edit/page.tsx
 *
 * Client component that loads patient data and renders the edit form.
 *
 * @route /dashboard/patients/:id/edit
 * @access Requires authentication and patient:update permission
 */

"use client";

import { use } from "react";
import { PatientEditForm } from "@/components/patients/patient-edit-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

/**
 * Patient edit page — renders the edit form prefilled with current data
 *
 * @param props - Route params containing patient ID
 */
export default function PatientEditPage({ params }: PageProps) {
  const { id } = use(params);

  return (
    <div className="container py-6">
      <PatientEditForm patientId={id} />
    </div>
  );
}
