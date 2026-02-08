/**
 * OPD Referral Management Page
 * Location: apps/hospital/app/dashboard/opd/referrals/page.tsx
 *
 * Client-side page for viewing and managing outgoing referrals.
 * Renders the ReferralList component with status filtering and pagination.
 *
 * @route /dashboard/opd/referrals
 * @access Requires authentication
 *
 * Requirements: 8.1, 8.4
 */

"use client";

import { ArrowRightLeft } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui";
import { ReferralList } from "@/components/opd/referral/referral-list";

// =============================================================================
// COMPONENT
// =============================================================================

/**
 * Referral management page displaying the referral tracking list
 *
 * Wraps the ReferralList component in a page-level Card with a title
 * and ArrowRightLeft icon. Provides the full referral management
 * interface with status filtering and paginated navigation.
 *
 * @component
 *
 * @example
 * ```tsx
 * // Rendered at /dashboard/opd/referrals
 * <OPDReferralsPage />
 * ```
 */
export default function OPDReferralsPage(): React.ReactNode {
  return (
    <div className="container py-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5" />
            Referral Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ReferralList />
        </CardContent>
      </Card>
    </div>
  );
}
