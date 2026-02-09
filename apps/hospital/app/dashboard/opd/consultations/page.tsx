/**
 * OPD Consultations Page
 * Location: apps/hospital/app/dashboard/opd/consultations/page.tsx
 *
 * Landing page for OPD consultations showing active consultations list
 * with the ability to open the full ConsultationWorkspace for any
 * selected appointment. Server Component that delegates to a client
 * content component for interactivity.
 *
 * @route /dashboard/opd/consultations
 * @access Requires authentication and appointment:read permission
 */

import { Suspense } from "react";
import { ConsultationsPageContent } from "./consultations-page-content";

export const metadata = {
  title: "Consultations | OPD",
  description:
    "Manage active OPD consultations and open consultation workspace",
};

/**
 * OPD consultations page — active consultations list with workspace access
 *
 * @returns Server-rendered consultations page with client-side content
 */
export default function OPDConsultationsPage(): React.ReactNode {
  return (
    <div className="container py-6">
      <Suspense
        fallback={<div className="h-96 animate-pulse bg-muted rounded-lg" />}
      >
        <ConsultationsPageContent />
      </Suspense>
    </div>
  );
}
