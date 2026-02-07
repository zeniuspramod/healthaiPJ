/**
 * Patient Documents Page
 * Location: apps/hospital/app/dashboard/patients/documents/page.tsx
 *
 * Server component that renders a document management hub.
 * Users search for a patient first, then view/upload documents.
 * Provides a centralized entry point for document workflows.
 *
 * @route /dashboard/patients/documents
 * @access Requires authentication and patient:read permission
 */

import { Suspense } from "react";
import {
  PatientDocumentsHub,
  PatientDocumentsHubSkeleton,
} from "@/components/patients/patient-documents-hub";

export const metadata = {
  title: "Patient Documents | Hospital Portal",
  description: "Search patients and manage their documents",
};

/**
 * Documents hub page — patient lookup + document management
 *
 * @returns Server-rendered page with Suspense fallback
 */
export default function PatientDocumentsPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<PatientDocumentsHubSkeleton />}>
        <PatientDocumentsHub />
      </Suspense>
    </div>
  );
}
