/**
 * OPD Walk-ins Page
 * Location: apps/hospital/app/dashboard/opd/walkins/page.tsx
 *
 * Placeholder for walk-in patient management.
 *
 * @route /dashboard/opd/walkins
 * @access Requires authentication
 */

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { UserCheck } from "lucide-react";

export const metadata = {
  title: "Walk-ins | OPD",
  description: "Manage walk-in patients",
};

/**
 * Walk-ins page placeholder
 */
export default function OPDWalkinsPage() {
  return (
    <div className="container py-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <UserCheck className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Walk-in Patients</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Walk-in patient registration and queue management coming soon.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
