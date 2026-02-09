/**
 * Leave Detail/Approval Page
 * Location: apps/hospital/app/dashboard/settings/leave/[id]/page.tsx
 * Requirements: 6.4 - Implement approval workflow
 */

import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { Skeleton } from '@healthai/ui'
import { LeaveApproval } from '@/components/leave/leave-approval'

export const metadata = {
  title: 'Leave Request Details | Hospital Portal',
  description: 'View and manage leave request',
}

interface LeaveDetailPageProps {
  params: Promise<{ id: string }>
}

export default async function LeaveDetailPage({ params }: LeaveDetailPageProps) {
  const { id } = await params

  if (!id) {
    notFound()
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Leave Request</h1>
        <p className="text-muted-foreground">
          View details and manage this leave request
        </p>
      </div>

      <Suspense fallback={<LeaveDetailSkeleton />}>
        <LeaveApproval leaveId={id} />
      </Suspense>
    </div>
  )
}

function LeaveDetailSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}
