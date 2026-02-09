/**
 * Shift Detail/Edit Page
 * Location: apps/hospital/app/dashboard/settings/shifts/[id]/page.tsx
 * Requirements: 3.6
 */

'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { ShiftForm } from '@/components/shift/shift-form'
import { useShift } from '@/lib/hooks/use-shift'
import { Card, CardContent, Skeleton, Button } from '@healthai/ui'
import { AlertCircle, ArrowLeft } from 'lucide-react'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function ShiftDetailPage({ params }: PageProps) {
  const { id } = use(params)
  const router = useRouter()
  const { data, error, isLoading } = useShift(id)

  if (isLoading) {
    return (
      <div className="container py-6">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="p-6 space-y-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="container py-6">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <p className="text-sm text-muted-foreground">
              {error?.message || 'Shift not found'}
            </p>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/settings/shifts')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Shifts
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container py-6">
      <ShiftForm mode="edit" initialData={data} />
    </div>
  )
}
