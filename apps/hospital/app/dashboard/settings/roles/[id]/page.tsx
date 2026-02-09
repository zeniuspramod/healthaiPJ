/**
 * Role Detail Page
 * Location: apps/hospital/app/dashboard/settings/roles/[id]/page.tsx
 * Requirements: 7.1, 7.3, 7.6, 7.7
 */

'use client'

import { use } from 'react'
import { useRouter } from 'next/navigation'
import { useRole } from '@/lib/hooks/use-role'
import { RoleForm } from '@/components/role/role-form'
import { RolePermissions } from '@/components/role/role-permissions'
import { RoleUsers } from '@/components/role/role-users'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Skeleton,
  Button,
  Badge,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@healthai/ui'
import {
  AlertCircle,
  ArrowLeft,
  Shield,
  ShieldCheck,
  Users,
  Key,
  Settings,
  Trash2,
} from 'lucide-react'

// ============================================================================
// TYPES
// ============================================================================

interface PageProps {
  params: Promise<{ id: string }>
}

// ============================================================================
// PAGE COMPONENT
// ============================================================================

export default function RoleDetailPage({ params }: PageProps) {
  const { id } = use(params)
  const router = useRouter()
  const { data: role, error, isLoading, mutate } = useRole(id)

  if (isLoading) {
    return <RoleDetailSkeleton />
  }

  if (error || !role) {
    return (
      <div className="container py-6">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="flex flex-col items-center justify-center p-8 space-y-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
            <p className="text-sm text-muted-foreground">
              {error?.message || 'Role not found'}
            </p>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/settings/roles')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Roles
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to delete "${role.displayName}"?`)) {
      return
    }

    try {
      const response = await fetch(`/api/v1/role/${id}`, { method: 'DELETE' })
      const result = await response.json()

      if (!response.ok) {
        alert(result.error?.message || 'Failed to delete role')
        return
      }

      router.push('/dashboard/settings/roles')
    } catch {
      alert('An error occurred while deleting the role')
    }
  }

  return (
    <div className="container py-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/dashboard/settings/roles')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            {role.isSystemRole ? (
              <ShieldCheck className="h-6 w-6 text-blue-500" />
            ) : (
              <Shield className="h-6 w-6 text-muted-foreground" />
            )}
            <div>
              <h1 className="text-2xl font-bold">{role.displayName}</h1>
              <p className="text-sm text-muted-foreground font-mono">{role.name}</p>
            </div>
          </div>
          <Badge variant={role.isSystemRole ? 'default' : 'outline'}>
            {role.isSystemRole ? 'System Role' : 'Custom Role'}
          </Badge>
          {!role.isActive && <Badge variant="secondary">Inactive</Badge>}
        </div>

        {!role.isSystemRole && (
          <Button variant="destructive" size="sm" onClick={handleDelete}>
            <Trash2 className="h-4 w-4 mr-2" />
            Delete
          </Button>
        )}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="permissions" className="space-y-6">
        <TabsList>
          <TabsTrigger value="permissions" className="gap-2">
            <Key className="h-4 w-4" />
            Permissions
            <Badge variant="secondary" className="ml-1">
              {role.permissionCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2">
            <Users className="h-4 w-4" />
            Users
            <Badge variant="secondary" className="ml-1">
              {role.userCount}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="permissions">
          <RolePermissions role={role} onUpdate={() => mutate()} />
        </TabsContent>

        <TabsContent value="users">
          <RoleUsers roleId={role.id} roleName={role.displayName} />
        </TabsContent>

        <TabsContent value="settings">
          <RoleForm mode="edit" initialData={role} onSuccess={() => mutate()} />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// ============================================================================
// SKELETON
// ============================================================================

function RoleDetailSkeleton() {
  return (
    <div className="container py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Skeleton className="h-9 w-20" />
        <Skeleton className="h-8 w-8" />
        <div>
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-32 mt-1" />
        </div>
        <Skeleton className="h-6 w-24" />
      </div>

      <div className="space-y-4">
        <Skeleton className="h-10 w-80" />
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-16 w-full" />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
