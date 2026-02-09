/**
 * OPD Follow-Up Management Page
 * Location: apps/hospital/app/dashboard/opd/followups/page.tsx
 *
 * Client-side page for viewing and managing follow-up appointments.
 * Renders the FollowUpList component with status filtering and pagination.
 *
 * @route /dashboard/opd/followups
 * @access Requires authentication
 *
 * Requirements: 7.5
 */

"use client";

import { Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { FollowUpList } from "@/components/opd/followup/followup-list";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Follow-up management page displaying the follow-up tracking list
 *
 * Wraps the FollowUpList component in a page-level Card with a title
 * and Calendar icon. Provides the full follow-up management interface
 * with status filtering and paginated navigation.
 *
 * @component
 *
 * @example
 * ```tsx
 * // Rendered at /dashboard/opd/followups
 * <OPDFollowupsPage />
 * ```
 */
export default function OPDFollowupsPage(): React.ReactNode {
  return (
    <div className="container py-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Follow-Up Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <FollowUpList />
        </CardContent>
      </Card>
    </div>
  );
}
