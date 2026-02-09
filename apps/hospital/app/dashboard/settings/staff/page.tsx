/**
 * Staff Members Settings Page
 * Location: apps/hospital/app/dashboard/settings/staff/page.tsx
 */

import { Suspense } from "react";
import { StaffMemberListSkeleton } from "@/components/staff-member/staff-member-list";
import { StaffMemberPageContent } from "@/components/staff-member/staff-member-page-content";

export const metadata = {
  title: "Staff Members | Settings",
  description: "Manage hospital staff members",
};

export default function StaffPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<StaffMemberListSkeleton />}>
        <StaffMemberPageContent />
      </Suspense>
    </div>
  );
}
