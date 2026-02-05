/**
 * Roles Settings Page
 * Location: apps/hospital/app/dashboard/settings/roles/page.tsx
 * Requirements: 7.1
 */

import { Suspense } from 'react'
import { RoleList, RoleListSkeleton } from '@/components/role'

export const metadata = {
  title: 'Roles & Permissions | Settings',
  description: 'Manage user roles and permissions',
}

export default function RolesPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<RoleListSkeleton />}>
        <RoleList />
      </Suspense>
    </div>
  )
}
