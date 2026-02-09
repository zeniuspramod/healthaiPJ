/**
 * Staff Member Detail Page
 * Location: apps/hospital/app/dashboard/settings/staff/[id]/page.tsx
 */

'use client'

import { use } from 'react'
import { notFound } from 'next/navigation'
import { StaffMemberForm } from '@/components/staff-member/staff-member-form'
import { useStaffMember } from '@/lib/hooks/use-staff-member'
import { Skeleton } from '@healthai/ui'

interface StaffDetailPageProps {
  params: Promise<{ id: string }>
}

export default function StaffDetailPage({ params }: StaffDetailPageProps) {
  const { id } = use(params)
  const { data: staffMember, error, isLoading } = useStaffMember(id)

  if (isLoading) {
    return (
      <div className="container py-6">
        <div className="max-w-4xl mx-auto space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-[600px] w-full" />
        </div>
      </div>
    )
  }

  if (error || !staffMember) {
    notFound()
  }

  return (
    <div className="container py-6">
      <StaffMemberForm mode="edit" initialData={staffMember} id={id} />
    </div>
  )
}
