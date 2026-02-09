/**
 * Departments Settings Page
 * Location: apps/hospital/app/dashboard/settings/departments/page.tsx
 */

import { Suspense } from 'react'
import { DepartmentList, DepartmentListSkeleton } from '@/components/department/department-list'

export const metadata = {
  title: 'Departments | Settings',
  description: 'Manage hospital departments',
}

export default function DepartmentsPage() {
  return (
    <div className="container py-6">
      <Suspense fallback={<DepartmentListSkeleton />}>
        <DepartmentList />
      </Suspense>
    </div>
  )
}
