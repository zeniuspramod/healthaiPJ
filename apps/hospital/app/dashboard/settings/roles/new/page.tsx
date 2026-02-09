/**
 * New Role Page
 * Location: apps/hospital/app/dashboard/settings/roles/new/page.tsx
 * Requirements: 7.2, 7.10
 */

import { Suspense } from 'react'
import { RoleForm, RoleFormSkeleton } from '@/components/role'

export const metadata = {
  title: 'Create Role | Settings',
  description: 'Create a new role or clone an existing one',
}

export default function NewRolePage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<RoleFormSkeleton />}>
        <RoleForm mode="create" />
      </Suspense>
    </div>
  )
}
