/**
 * OPD Consultations Page
 * Location: apps/hospital/app/dashboard/opd/consultations/page.tsx
 *
 * Placeholder for active consultation management.
 *
 * @route /dashboard/opd/consultations
 * @access Requires authentication
 */

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { Stethoscope } from "lucide-react";

export const metadata = {
  title: "Consultations | OPD",
  description: "Manage active consultations",
};

/**
 * Consultations page placeholder
 */
export default function OPDConsultationsPage() {
  return (
    <div className="container py-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Consultations</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Active consultation tracking and management coming soon.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
