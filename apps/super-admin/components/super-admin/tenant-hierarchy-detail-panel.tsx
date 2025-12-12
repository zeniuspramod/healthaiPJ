"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui"
import { Badge } from "@/components/ui"
import { Button } from "@/components/ui"
import { Separator } from "@/components/ui"
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Database,
  Link as LinkIcon,
  Users,
  ExternalLink,
  Loader2,
} from "lucide-react"
import Link from "next/link"

interface TenantSpecialty {
  id: string
  specialty: {
    id: string
    name: string
    description?: string
  }
}

interface IntegrationAssignment {
  id: string
  template: {
    name: string
    provider: string
    category: string
  }
  isShared: boolean
}

interface TenantDetails {
  id: string
  name: string
  type: string
  email: string
  phone: string
  street?: string
  city?: string
  state?: string
  zipCode?: string
  country?: string
  deploymentModel: string
  parentTenant?: {
    id: string
    name: string
  }
  specialties: TenantSpecialty[]
  integrationAssignments: IntegrationAssignment[]
}

interface TenantHierarchyDetailPanelProps {
  tenant: TenantDetails | null
  isLoading?: boolean
}

export function TenantHierarchyDetailPanel({
  tenant,
  isLoading,
}: TenantHierarchyDetailPanelProps) {
  if (isLoading) {
    return (
      <Card className="h-full">
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-secondary" />
        </CardContent>
      </Card>
    )
  }

  if (!tenant) {
    return (
      <Card className="h-full">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <Building2 className="h-12 w-12 text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Select a tenant to view details</p>
          <p className="text-sm text-muted-foreground mt-1">
            Click on a tenant in the hierarchy tree
          </p>
        </CardContent>
      </Card>
    )
  }

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      hospital: "bg-blue-100 text-blue-800",
      clinic: "bg-purple-100 text-purple-800",
      practice: "bg-indigo-100 text-indigo-800",
    }
    return (
      <Badge variant="outline" className={colors[type] || "bg-gray-100 text-gray-800"}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    )
  }

  const getDeploymentModelBadge = (model: string) => {
    const colors: Record<string, string> = {
      shared: "bg-teal-100 text-teal-800",
      isolated: "bg-purple-100 text-purple-800",
    }
    return (
      <Badge variant="outline" className={colors[model] || "bg-gray-100 text-gray-800"}>
        {model.charAt(0).toUpperCase() + model.slice(1)}
      </Badge>
    )
  }

  return (
    <Card className="h-full overflow-auto">
      <CardHeader className="border-b">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <CardTitle className="text-xl text-[#1E3A5F]">{tenant.name}</CardTitle>
              {getTypeBadge(tenant.type)}
            </div>
            <p className="text-sm text-muted-foreground">Tenant ID: {tenant.id}</p>
          </div>
          <Link href={`/tenants/${tenant.id}`}>
            <Button variant="outline" size="sm">
              <ExternalLink className="h-4 w-4 mr-2" />
              Full Details
            </Button>
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-6">
        {/* Contact Information */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1E3A5F]">Contact Information</h3>
          <div className="space-y-2">
            <div className="flex items-start gap-2 text-sm">
              <Mail className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="text-muted-foreground">{tenant.email}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <Phone className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="text-muted-foreground">{tenant.phone}</span>
            </div>
            <div className="flex items-start gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <span className="text-muted-foreground">
                {[tenant.street, tenant.city, tenant.state, tenant.zipCode, tenant.country]
                  .filter(Boolean)
                  .join(', ') || 'No address provided'}
              </span>
            </div>
          </div>
        </div>

        <Separator />

        {/* Database Strategy */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1E3A5F]">Database Strategy</h3>
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-muted-foreground" />
            {getDeploymentModelBadge(tenant.deploymentModel)}
          </div>
        </div>

        <Separator />

        {/* Parent Tenant */}
        {tenant.parentTenant && (
          <>
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#1E3A5F]">Parent Organization</h3>
              <Link href={`/tenants/${tenant.parentTenant.id}`}>
                <div className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                  <LinkIcon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm text-secondary hover:underline">
                    {tenant.parentTenant.name}
                  </span>
                </div>
              </Link>
            </div>
            <Separator />
          </>
        )}

        {/* Specialties */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1E3A5F]">Specialties</h3>
          {tenant.specialties && tenant.specialties.length > 0 ? (
            <div className="space-y-2">
              {tenant.specialties.map((tenantSpecialty) => (
                <div
                  key={tenantSpecialty.id}
                  className="p-2 rounded-lg bg-gray-50"
                >
                  <p className="text-sm font-medium text-[#1E3A5F]">
                    {tenantSpecialty.specialty.name}
                  </p>
                  {tenantSpecialty.specialty.description && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {tenantSpecialty.specialty.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No specialties configured</p>
          )}
        </div>

        <Separator />

        {/* Integration Assignments */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-[#1E3A5F]">Integration Assignments</h3>
          {tenant.integrationAssignments && tenant.integrationAssignments.length > 0 ? (
            <div className="space-y-2">
              {tenant.integrationAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-gray-50"
                >
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-[#1E3A5F]">
                        {assignment.template.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {assignment.template.provider} • {assignment.template.category}
                      </p>
                    </div>
                  </div>
                  {assignment.isShared && (
                    <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700">
                      Shared
                    </Badge>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No integrations configured</p>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

