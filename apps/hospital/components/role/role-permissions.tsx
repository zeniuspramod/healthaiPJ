/**
 * Role Permissions Component
 * Location: apps/hospital/components/role/role-permissions.tsx
 * Requirements: 7.3, 7.4, 7.6
 */

'use client'

import { useState, useMemo } from 'react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Checkbox,
  Input,
  Skeleton,
  Badge,
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@healthai/ui'
import {
  Search,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle,
  Shield,
  Stethoscope,
  Building2,
  Wallet,
} from 'lucide-react'
import { usePermissionsByCategory, useAssignPermissions } from '@/lib/hooks/use-role'
import type { PermissionResponse, RoleDetailResponse } from '@/services/role'

// ============================================================================
// CONSTANTS
// ============================================================================

const CATEGORY_CONFIG = {
  clinical: {
    label: 'Clinical',
    icon: Stethoscope,
    description: 'Patient care, appointments, prescriptions, lab orders',
    color: 'text-green-600',
  },
  administrative: {
    label: 'Administrative',
    icon: Building2,
    description: 'Staff, departments, shifts, attendance, leave',
    color: 'text-blue-600',
  },
  financial: {
    label: 'Financial',
    icon: Wallet,
    description: 'Billing, invoices, payments, rate lists',
    color: 'text-amber-600',
  },
} as const

type CategoryKey = keyof typeof CATEGORY_CONFIG

// ============================================================================
// TYPES
// ============================================================================

interface RolePermissionsProps {
  role: RoleDetailResponse
  onUpdate?: () => void
}

// ============================================================================
// COMPONENT
// ============================================================================

export function RolePermissions({ role, onUpdate }: RolePermissionsProps) {
  const [search, setSearch] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    new Set(role.permissions.map((p) => p.id))
  )
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const { data: permissionsByCategory, isLoading, error } = usePermissionsByCategory()
  const { trigger: assignPermissions, isMutating } = useAssignPermissions(role.id)

  // Filter permissions by search
  const filteredPermissions = useMemo(() => {
    if (!permissionsByCategory) return null
    if (!search) return permissionsByCategory

    const searchLower = search.toLowerCase()
    const filtered: Record<CategoryKey, PermissionResponse[]> = {
      clinical: [],
      administrative: [],
      financial: [],
    }

    for (const category of Object.keys(filtered) as CategoryKey[]) {
      filtered[category] = permissionsByCategory[category].filter(
        (p) =>
          p.displayName.toLowerCase().includes(searchLower) ||
          p.resource.toLowerCase().includes(searchLower) ||
          p.action.toLowerCase().includes(searchLower)
      )
    }

    return filtered
  }, [permissionsByCategory, search])

  // Check if there are unsaved changes
  const hasChanges = useMemo(() => {
    const currentIds = new Set(role.permissions.map((p) => p.id))
    if (selectedIds.size !== currentIds.size) return true
    const selectedArray = Array.from(selectedIds)
    for (const id of selectedArray) {
      if (!currentIds.has(id)) return true
    }
    return false
  }, [selectedIds, role.permissions])

  // Handlers
  const handleTogglePermission = (permissionId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(permissionId)) {
        next.delete(permissionId)
      } else {
        next.add(permissionId)
      }
      return next
    })
    setSubmitSuccess(false)
  }

  const handleToggleCategory = (category: CategoryKey, permissions: PermissionResponse[]) => {
    const categoryIds = permissions.map((p) => p.id)
    const allSelected = categoryIds.every((id) => selectedIds.has(id))

    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        categoryIds.forEach((id) => next.delete(id))
      } else {
        categoryIds.forEach((id) => next.add(id))
      }
      return next
    })
    setSubmitSuccess(false)
  }

  const handleSave = async () => {
    setSubmitError(null)
    setSubmitSuccess(false)

    try {
      await assignPermissions({ permissionIds: Array.from(selectedIds) })
      setSubmitSuccess(true)
      onUpdate?.()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save permissions')
    }
  }

  if (isLoading) return <RolePermissionsSkeleton />

  if (error || !filteredPermissions) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center p-8">
          <AlertCircle className="h-12 w-12 text-destructive mb-4" />
          <p className="text-sm text-muted-foreground">Failed to load permissions</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-muted-foreground" />
            <div>
              <CardTitle>Permissions</CardTitle>
              <CardDescription>
                {selectedIds.size} permissions selected
              </CardDescription>
            </div>
          </div>
          <Button onClick={handleSave} disabled={!hasChanges || isMutating}>
            {isMutating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </Button>
        </div>

        {/* Search */}
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search permissions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {/* Alerts */}
        {submitError && (
          <div className="flex items-center gap-2 p-3 mt-4 bg-destructive/10 border border-destructive/20 rounded-md">
            <AlertCircle className="h-4 w-4 text-destructive" />
            <p className="text-sm text-destructive">{submitError}</p>
          </div>
        )}
        {submitSuccess && (
          <div className="flex items-center gap-2 p-3 mt-4 bg-green-50 border border-green-200 rounded-md">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <p className="text-sm text-green-700">Permissions saved successfully!</p>
          </div>
        )}
      </CardHeader>

      <CardContent>
        <Accordion type="multiple" defaultValue={['clinical', 'administrative', 'financial']}>
          {(Object.keys(CATEGORY_CONFIG) as CategoryKey[]).map((category) => {
            const config = CATEGORY_CONFIG[category]
            const permissions = filteredPermissions[category]
            const selectedCount = permissions.filter((p) => selectedIds.has(p.id)).length
            const allSelected = permissions.length > 0 && selectedCount === permissions.length

            return (
              <AccordionItem key={category} value={category}>
                <AccordionTrigger className="hover:no-underline">
                  <div className="flex items-center gap-3 flex-1">
                    <config.icon className={`h-5 w-5 ${config.color}`} />
                    <div className="text-left">
                      <div className="font-medium">{config.label}</div>
                      <div className="text-xs text-muted-foreground font-normal">
                        {config.description}
                      </div>
                    </div>
                    <Badge variant="secondary" className="ml-auto mr-4">
                      {selectedCount}/{permissions.length}
                    </Badge>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-1 pt-2">
                    {/* Select All */}
                    <div
                      className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer border-b mb-2"
                      onClick={() => handleToggleCategory(category, permissions)}
                    >
                      <Checkbox checked={allSelected} />
                      <span className="text-sm font-medium">Select All {config.label}</span>
                    </div>

                    {/* Permission List */}
                    {permissions.length === 0 ? (
                      <p className="text-sm text-muted-foreground p-2">
                        No permissions match your search
                      </p>
                    ) : (
                      <PermissionList
                        permissions={permissions}
                        selectedIds={selectedIds}
                        onToggle={handleTogglePermission}
                      />
                    )}
                  </div>
                </AccordionContent>
              </AccordionItem>
            )
          })}
        </Accordion>
      </CardContent>
    </Card>
  )
}

// ============================================================================
// SUB-COMPONENTS
// ============================================================================

function PermissionList({
  permissions,
  selectedIds,
  onToggle,
}: {
  permissions: PermissionResponse[]
  selectedIds: Set<string>
  onToggle: (id: string) => void
}) {
  // Group by resource
  const grouped = useMemo(() => {
    const groups: Record<string, PermissionResponse[]> = {}
    for (const permission of permissions) {
      if (!groups[permission.resource]) {
        groups[permission.resource] = []
      }
      groups[permission.resource].push(permission)
    }
    return groups
  }, [permissions])

  return (
    <div className="space-y-4">
      {Object.entries(grouped).map(([resource, perms]) => (
        <div key={resource} className="space-y-1">
          <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide px-2">
            {resource.replace(/_/g, ' ')}
          </div>
          {perms.map((permission) => (
            <div
              key={permission.id}
              className="flex items-center gap-3 p-2 rounded-md hover:bg-muted/50 cursor-pointer"
              onClick={() => onToggle(permission.id)}
            >
              <Checkbox checked={selectedIds.has(permission.id)} />
              <div className="flex-1">
                <div className="text-sm">{permission.displayName}</div>
                {permission.description && (
                  <div className="text-xs text-muted-foreground">
                    {permission.description}
                  </div>
                )}
              </div>
              <Badge variant="outline" className="text-xs">
                {permission.action}
              </Badge>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}

// ============================================================================
// SKELETON
// ============================================================================

export function RolePermissionsSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <Skeleton className="h-6 w-32" />
            <Skeleton className="h-4 w-24 mt-1" />
          </div>
          <Skeleton className="h-10 w-32" />
        </div>
        <Skeleton className="h-10 w-full mt-4" />
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <div className="pl-4 space-y-2">
                {Array.from({ length: 4 }).map((_, j) => (
                  <Skeleton key={j} className="h-10 w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
