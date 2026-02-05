/**
 * Leave Balance Display Component
 * Location: apps/hospital/components/leave/leave-balance.tsx
 * Requirements: 6.6 - Display leave balance by type for each staff member
 */

'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
  Progress,
} from '@healthai/ui'
import { AlertCircle, Calendar, User } from 'lucide-react'
import { useLeaveBalance } from '@/lib/hooks/use-leave'
import type { LeaveBalanceItem } from '@/services/leave'

// ============================================================================
// TYPES
// ============================================================================

interface LeaveBalanceProps {
  staffMemberId: string
  year?: number
}

// ============================================================================
// CONSTANTS
// ============================================================================

const LEAVE_TYPE_COLORS: Record<string, string> = {
  casual: 'bg-blue-500',
  sick: 'bg-red-500',
  earned: 'bg-green-500',
  maternity: 'bg-pink-500',
  paternity: 'bg-purple-500',
  unpaid: 'bg-gray-500',
  compensatory: 'bg-orange-500',
}

// ============================================================================
// COMPONENT
// ============================================================================

export function LeaveBalance({ staffMemberId, year }: LeaveBalanceProps) {
  const { data, error, isLoading } = useLeaveBalance(staffMemberId, year)

  if (isLoading) return <LeaveBalanceSkeleton />

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <AlertCircle className="h-8 w-8 text-destructive mb-2" />
          <p className="text-sm text-muted-foreground">Failed to load leave balance</p>
        </CardContent>
      </Card>
    )
  }

  if (!data) return null

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-muted-foreground" />
            <CardTitle>Leave Balance</CardTitle>
          </div>
          <span className="text-sm text-muted-foreground">Year: {data.year}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <User className="h-4 w-4" />
          <span>{data.staffName}</span>
          <span className="text-xs">({data.employeeId})</span>
        </div>
      </CardHeader>

      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.balances.map((balance) => (
            <LeaveBalanceCard key={balance.leaveType} balance={balance} />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function LeaveBalanceCard({ balance }: { balance: LeaveBalanceItem }) {
  const isUnlimited = balance.entitled === -1
  const usedPercentage = isUnlimited
    ? 0
    : balance.entitled > 0
    ? ((balance.taken + balance.pending) / balance.entitled) * 100
    : 0

  return (
    <div className="p-4 border rounded-lg space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-medium">{balance.label}</h4>
        <div
          className={`w-3 h-3 rounded-full ${LEAVE_TYPE_COLORS[balance.leaveType] || 'bg-gray-400'}`}
        />
      </div>

      {isUnlimited ? (
        <div className="text-center py-2">
          <span className="text-2xl font-bold text-muted-foreground">∞</span>
          <p className="text-xs text-muted-foreground">Unlimited</p>
        </div>
      ) : (
        <>
          <Progress value={Math.min(usedPercentage, 100)} className="h-2" />

          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <p className="text-muted-foreground">Entitled</p>
              <p className="font-medium">{balance.entitled}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Available</p>
              <p className="font-medium text-green-600">{balance.available}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Taken</p>
              <p className="font-medium">{balance.taken}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Pending</p>
              <p className="font-medium text-yellow-600">{balance.pending}</p>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

// ============================================================================
// SKELETON
// ============================================================================

export function LeaveBalanceSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-60" />
      </CardHeader>
      <CardContent>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="p-4 border rounded-lg space-y-3">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="h-2 w-full" />
              <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
