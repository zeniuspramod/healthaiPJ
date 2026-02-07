/**
 * OPD Prescriptions Page
 * Location: apps/hospital/app/dashboard/opd/prescriptions/page.tsx
 *
 * Placeholder for prescription management.
 *
 * @route /dashboard/opd/prescriptions
 * @access Requires authentication
 */

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Pill } from "lucide-react";

export const metadata = {
  title: "Prescriptions | OPD",
  description: "Manage patient prescriptions",
};

/**
 * Prescriptions page placeholder
 */
export default function OPDPrescriptionsPage() {
  return (
    <div className="container py-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Pill className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Prescriptions</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Prescription creation and management coming soon.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
