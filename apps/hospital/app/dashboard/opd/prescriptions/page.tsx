/**
 * OPD Prescriptions Page
 * Location: apps/hospital/app/dashboard/opd/prescriptions/page.tsx
 *
 * Landing page for OPD prescriptions showing active consultations list
 * with the ability to open the PrescriptionBuilder for any selected
 * appointment. Server Component that delegates to a client content
 * component for interactivity.
 *
 * @route /dashboard/opd/prescriptions
 * @access Requires authentication and appointment:read permission
 *
 * Requirements: 4.1
 */

import { Suspense } from "react";
import { PrescriptionsPageContent } from "./prescriptions-page-content";

export const metadata = {
  title: "Prescriptions | OPD",
  description: "Create and manage patient prescriptions",
};

/**
 * OPD prescriptions page — consultation list with prescription builder access
 *
 * @returns Server-rendered prescriptions page with client-side content
 */
export default function OPDPrescriptionsPage(): React.ReactNode {
  return (
    <div className="container py-6">
      <Suspense
        fallback={<div className="h-96 animate-pulse bg-muted rounded-lg" />}
      >
        <PrescriptionsPageContent />
      </Suspense>
    </div>
  );
}
