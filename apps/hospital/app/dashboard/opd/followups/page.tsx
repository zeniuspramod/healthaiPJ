/**
 * OPD Follow-ups Page
 * Location: apps/hospital/app/dashboard/opd/followups/page.tsx
 *
 * Placeholder for follow-up appointment management.
 *
 * @route /dashboard/opd/followups
 * @access Requires authentication
 */

import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { CalendarCheck } from "lucide-react";

export const metadata = {
  title: "Follow-ups | OPD",
  description: "Manage follow-up appointments",
};

/**
 * Follow-ups page placeholder
 */
export default function OPDFollowupsPage() {
  return (
    <div className="container py-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <CalendarCheck className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Follow-ups</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Follow-up scheduling and tracking coming soon.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
