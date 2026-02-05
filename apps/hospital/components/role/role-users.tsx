/**
 * Role Users Component
 * Location: apps/hospital/components/role/role-users.tsx
 * Requirements: 7.7
 */

'use client'

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Skeleton,
  Badge,
} from '@healthai/ui'
import { Users, AlertCircle, Calendar } from 'lucide-react'
import { useRoleUsers } from '@/lib/hooks/use-role'
import { formatDate } from '@/lib/infrastructure/india-formatters'

// ============================================================================
// TYPES
// ============================================================================

interface RoleUsersProps {
  roleId: string
  roleName: string
}

// ============================================================================
// COMPONENT
// ============================================================================

export function RoleUsers({ roleId, roleName }: RoleUsersProps) {
  const { data, isLoading, error } = useRoleUsers(roleId)

  if (isLoading) return <RoleUsersSkeleton />

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <p className="text-sm text-muted-foreground">Failed to load users</p>
        </CardContent>
      </Card>
    )
  }

  const users = data?.users ?? []

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" />
          <div>
            <CardTitle>Users with this Role</CardTitle>
            <CardDescription>
              {users.length} user{users.length !== 1 ? 's' : ''} assigned to {roleName}
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {users.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8">
            <Users className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-sm text-muted-foreground">
              No users are assigned to this role
            </p>
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead>Expires</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell className="font-medium">
                    {user.firstName} {user.lastName}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {user.email}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      {formatDate(user.assignedAt)}
                    </div>
                  </TableCell>
                  <TableCell>
                    {user.expiresAt ? (
                      <Badge variant="outline">
                        {formatDate(user.expiresAt)}
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Never</Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SKELETON
// ============================================================================

export function RoleUsersSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Skeleton className="h-5 w-5" />
          <div>
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-4 w-32 mt-1" />
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
