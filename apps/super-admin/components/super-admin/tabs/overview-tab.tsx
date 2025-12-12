"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui"
import { Badge } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui"
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Clock,
  HardDrive,
  Edit,
  Save,
  X,
  Loader2,
} from "lucide-react"
import { format } from "date-fns"
import Link from "next/link"
import { useToast } from "@/components/ui"

const TIMEZONES = [
  { value: 'UTC', label: 'UTC' },
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Phoenix', label: 'Arizona Time (MST)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HST)' },
  { value: 'Europe/London', label: 'London (GMT)' },
  { value: 'Europe/Paris', label: 'Paris (CET)' },
  { value: 'Asia/Dubai', label: 'Dubai (GST)' },
  { value: 'Asia/Kolkata', label: 'India (IST)' },
  { value: 'Asia/Singapore', label: 'Singapore (SGT)' },
  { value: 'Asia/Tokyo', label: 'Tokyo (JST)' },
  { value: 'Australia/Sydney', label: 'Sydney (AEDT)' },
]

interface OverviewTabProps {
  tenant: any
  onRefresh?: () => void
}

export function OverviewTab({ tenant, onRefresh }: OverviewTabProps) {
  const { toast } = useToast()
  const [isEditing, setIsEditing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [editedData, setEditedData] = useState({
    street: tenant.street || "",
    city: tenant.city || "",
    state: tenant.state || "",
    zipCode: tenant.zipCode || "",
    country: tenant.country || "USA",
    phone: tenant.phone || "",
    email: tenant.email || "",
    timezone: tenant.timezone || "UTC",
    primaryContactName: tenant.primaryContactName || "",
    primaryContactEmail: tenant.primaryContactEmail || "",
    primaryContactPhone: tenant.primaryContactPhone || "",
    primaryContactTitle: tenant.primaryContactTitle || "",
    adminContactName: tenant.adminContactName || "",
    adminContactEmail: tenant.adminContactEmail || "",
    adminContactPhone: tenant.adminContactPhone || "",
    adminContactTitle: tenant.adminContactTitle || "",
    billingContactName: tenant.billingContactName || "",
    billingContactEmail: tenant.billingContactEmail || "",
    billingContactPhone: tenant.billingContactPhone || "",
    billingContactTitle: tenant.billingContactTitle || "",
  })

  const handleSave = async () => {
    try {
      setIsSaving(true)
      const response = await fetch(`/api/tenants/${tenant.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editedData),
      })

      if (response.ok) {
        toast({
          title: "Success",
          description: "Tenant details updated successfully",
        })
        setIsEditing(false)
        if (onRefresh) onRefresh()
      } else {
        const error = await response.json()
        toast({
          title: "Error",
          description: error.error || "Failed to update tenant details",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Failed to update tenant:", error)
      toast({
        title: "Error",
        description: "Failed to update tenant details",
        variant: "destructive",
      })
    } finally {
      setIsSaving(false)
    }
  }

  const handleCancel = () => {
    setEditedData({
      street: tenant.street || "",
      city: tenant.city || "",
      state: tenant.state || "",
      zipCode: tenant.zipCode || "",
      country: tenant.country || "USA",
      phone: tenant.phone || "",
      email: tenant.email || "",
      timezone: tenant.timezone || "UTC",
      primaryContactName: tenant.primaryContactName || "",
      primaryContactEmail: tenant.primaryContactEmail || "",
      primaryContactPhone: tenant.primaryContactPhone || "",
      primaryContactTitle: tenant.primaryContactTitle || "",
      adminContactName: tenant.adminContactName || "",
      adminContactEmail: tenant.adminContactEmail || "",
      adminContactPhone: tenant.adminContactPhone || "",
      adminContactTitle: tenant.adminContactTitle || "",
      billingContactName: tenant.billingContactName || "",
      billingContactEmail: tenant.billingContactEmail || "",
      billingContactPhone: tenant.billingContactPhone || "",
      billingContactTitle: tenant.billingContactTitle || "",
    })
    setIsEditing(false)
  }
  // Safe date formatter
  const safeFormat = (date: any, formatStr: string) => {
    if (!date) return "N/A"
    try {
      const dateObj = new Date(date)
      if (isNaN(dateObj.getTime())) return "Invalid Date"
      return format(dateObj, formatStr)
    } catch {
      return "Invalid Date"
    }
  }

  return (
    <div className="space-y-4">
      {/* Edit/Save/Cancel Buttons */}
      <div className="flex justify-end gap-2">
        {!isEditing ? (
          <Button
            onClick={() => setIsEditing(true)}
            variant="outline"
            size="sm"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit Details
          </Button>
        ) : (
          <>
            <Button
              onClick={handleCancel}
              variant="outline"
              size="sm"
              disabled={isSaving}
            >
              <X className="h-4 w-4 mr-2" />
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              size="sm"
              disabled={isSaving}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Changes
                </>
              )}
            </Button>
          </>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Contact Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">Contact Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Primary Contact */}
            <div>
              <p className="text-sm font-semibold text-[#1E3A5F] mb-2">Primary Contact</p>
              {isEditing ? (
                <div className="space-y-2">
                  <div>
                    <Label htmlFor="primaryContactName" className="text-xs">Name</Label>
                    <Input
                      id="primaryContactName"
                      value={editedData.primaryContactName}
                      onChange={(e) => setEditedData({ ...editedData, primaryContactName: e.target.value })}
                      placeholder="John Doe"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="primaryContactTitle" className="text-xs">Title</Label>
                    <Input
                      id="primaryContactTitle"
                      value={editedData.primaryContactTitle}
                      onChange={(e) => setEditedData({ ...editedData, primaryContactTitle: e.target.value })}
                      placeholder="CEO"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="primaryContactEmail" className="text-xs">Email</Label>
                    <Input
                      id="primaryContactEmail"
                      type="email"
                      value={editedData.primaryContactEmail}
                      onChange={(e) => setEditedData({ ...editedData, primaryContactEmail: e.target.value })}
                      placeholder="john@example.com"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="primaryContactPhone" className="text-xs">Phone</Label>
                    <Input
                      id="primaryContactPhone"
                      value={editedData.primaryContactPhone}
                      onChange={(e) => setEditedData({ ...editedData, primaryContactPhone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="text-sm"
                    />
                  </div>
                </div>
              ) : tenant.primaryContactName ? (
                <div className="space-y-2 pl-4 border-l-2 border-blue-200">
                  <p className="text-sm">
                    <span className="font-medium">{tenant.primaryContactName}</span>
                    {tenant.primaryContactTitle && <span className="text-muted-foreground"> ({tenant.primaryContactTitle})</span>}
                  </p>
                  {tenant.primaryContactEmail && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      {tenant.primaryContactEmail}
                    </div>
                  )}
                  {tenant.primaryContactPhone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      {tenant.primaryContactPhone}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground pl-4">No primary contact configured</p>
              )}
            </div>

            {/* Admin Contact */}
            <div>
              <p className="text-sm font-semibold text-[#1E3A5F] mb-2">Admin Contact</p>
              {isEditing ? (
                <div className="space-y-2">
                  <div>
                    <Label htmlFor="adminContactName" className="text-xs">Name</Label>
                    <Input
                      id="adminContactName"
                      value={editedData.adminContactName}
                      onChange={(e) => setEditedData({ ...editedData, adminContactName: e.target.value })}
                      placeholder="Jane Smith"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="adminContactTitle" className="text-xs">Title</Label>
                    <Input
                      id="adminContactTitle"
                      value={editedData.adminContactTitle}
                      onChange={(e) => setEditedData({ ...editedData, adminContactTitle: e.target.value })}
                      placeholder="IT Manager"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="adminContactEmail" className="text-xs">Email</Label>
                    <Input
                      id="adminContactEmail"
                      type="email"
                      value={editedData.adminContactEmail}
                      onChange={(e) => setEditedData({ ...editedData, adminContactEmail: e.target.value })}
                      placeholder="jane@example.com"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="adminContactPhone" className="text-xs">Phone</Label>
                    <Input
                      id="adminContactPhone"
                      value={editedData.adminContactPhone}
                      onChange={(e) => setEditedData({ ...editedData, adminContactPhone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="text-sm"
                    />
                  </div>
                </div>
              ) : tenant.adminContactName ? (
                <div className="space-y-2 pl-4 border-l-2 border-green-200">
                  <p className="text-sm">
                    <span className="font-medium">{tenant.adminContactName}</span>
                    {tenant.adminContactTitle && <span className="text-muted-foreground"> ({tenant.adminContactTitle})</span>}
                  </p>
                  {tenant.adminContactEmail && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      {tenant.adminContactEmail}
                    </div>
                  )}
                  {tenant.adminContactPhone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      {tenant.adminContactPhone}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground pl-4">No admin contact configured</p>
              )}
            </div>

            {/* Billing Contact */}
            <div>
              <p className="text-sm font-semibold text-[#1E3A5F] mb-2">Billing Contact</p>
              {isEditing ? (
                <div className="space-y-2">
                  <div>
                    <Label htmlFor="billingContactName" className="text-xs">Name</Label>
                    <Input
                      id="billingContactName"
                      value={editedData.billingContactName}
                      onChange={(e) => setEditedData({ ...editedData, billingContactName: e.target.value })}
                      placeholder="Bob Johnson"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="billingContactTitle" className="text-xs">Title</Label>
                    <Input
                      id="billingContactTitle"
                      value={editedData.billingContactTitle}
                      onChange={(e) => setEditedData({ ...editedData, billingContactTitle: e.target.value })}
                      placeholder="CFO"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="billingContactEmail" className="text-xs">Email</Label>
                    <Input
                      id="billingContactEmail"
                      type="email"
                      value={editedData.billingContactEmail}
                      onChange={(e) => setEditedData({ ...editedData, billingContactEmail: e.target.value })}
                      placeholder="bob@example.com"
                      className="text-sm"
                    />
                  </div>
                  <div>
                    <Label htmlFor="billingContactPhone" className="text-xs">Phone</Label>
                    <Input
                      id="billingContactPhone"
                      value={editedData.billingContactPhone}
                      onChange={(e) => setEditedData({ ...editedData, billingContactPhone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="text-sm"
                    />
                  </div>
                </div>
              ) : tenant.billingContactName ? (
                <div className="space-y-2 pl-4 border-l-2 border-purple-200">
                  <p className="text-sm">
                    <span className="font-medium">{tenant.billingContactName}</span>
                    {tenant.billingContactTitle && <span className="text-muted-foreground"> ({tenant.billingContactTitle})</span>}
                  </p>
                  {tenant.billingContactEmail && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Mail className="h-4 w-4" />
                      {tenant.billingContactEmail}
                    </div>
                  )}
                  {tenant.billingContactPhone && (
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Phone className="h-4 w-4" />
                      {tenant.billingContactPhone}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground pl-4">No billing contact configured</p>
              )}
            </div>



            {/* Address Section */}
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-[#1E3A5F] mb-2">Address</p>
                {isEditing ? (
                  <div className="space-y-2">
                    <div>
                      <Label htmlFor="street" className="text-xs">Street Address</Label>
                      <Input
                        id="street"
                        value={editedData.street}
                        onChange={(e) => setEditedData({ ...editedData, street: e.target.value })}
                        placeholder="123 Main Street"
                        className="text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="city" className="text-xs">City</Label>
                        <Input
                          id="city"
                          value={editedData.city}
                          onChange={(e) => setEditedData({ ...editedData, city: e.target.value })}
                          placeholder="City"
                          className="text-sm"
                        />
                      </div>
                      <div>
                        <Label htmlFor="state" className="text-xs">State</Label>
                        <Input
                          id="state"
                          value={editedData.state}
                          onChange={(e) => setEditedData({ ...editedData, state: e.target.value })}
                          placeholder="State"
                          className="text-sm"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <Label htmlFor="zipCode" className="text-xs">Zip Code</Label>
                        <Input
                          id="zipCode"
                          value={editedData.zipCode}
                          onChange={(e) => setEditedData({ ...editedData, zipCode: e.target.value })}
                          placeholder="12345"
                          className="text-sm"
                        />
                      </div>
                      <div>
                        <Label htmlFor="country" className="text-xs">Country</Label>
                        <Input
                          id="country"
                          value={editedData.country}
                          onChange={(e) => setEditedData({ ...editedData, country: e.target.value })}
                          placeholder="USA"
                          className="text-sm"
                        />
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    {tenant.street && <p>{tenant.street}</p>}
                    {(tenant.city || tenant.state || tenant.zipCode) && (
                      <p>
                        {tenant.city}{tenant.city && tenant.state ? ", " : ""}{tenant.state} {tenant.zipCode}
                      </p>
                    )}
                    {tenant.country && <p>{tenant.country}</p>}
                    {!tenant.street && !tenant.city && tenant.address && <p>{tenant.address}</p>}
                  </div>
                )}
              </div>
            </div>

            {/* Phone */}
            {!tenant.primaryContactName && (
              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1E3A5F]">Phone</p>
                  {isEditing ? (
                    <Input
                      value={editedData.phone}
                      onChange={(e) => setEditedData({ ...editedData, phone: e.target.value })}
                      placeholder="+1 (555) 123-4567"
                      className="text-sm mt-1"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">{tenant.phone}</p>
                  )}
                </div>
              </div>
            )}

            {/* Email */}
            {!tenant.primaryContactName && (
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-[#1E3A5F]">Email</p>
                  {isEditing ? (
                    <Input
                      type="email"
                      value={editedData.email}
                      onChange={(e) => setEditedData({ ...editedData, email: e.target.value })}
                      placeholder="contact@hospital.com"
                      className="text-sm mt-1"
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">{tenant.email}</p>
                  )}
                </div>
              </div>
            )}

            {/* Timezone */}
            <div className="flex items-start gap-3">
              <Clock className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-medium text-[#1E3A5F]">Timezone</p>
                {isEditing ? (
                  <Select
                    value={editedData.timezone}
                    onValueChange={(value: string) => setEditedData({ ...editedData, timezone: value })}
                  >
                    <SelectTrigger className="text-sm mt-1">
                      <SelectValue placeholder="Select timezone" />
                    </SelectTrigger>
                    <SelectContent>
                      {TIMEZONES.map((tz) => (
                        <SelectItem key={tz.value} value={tz.value}>
                          {tz.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm text-muted-foreground">{tenant.timezone}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* System Information */}
        <Card>
          <CardHeader>
            <CardTitle className="text-[#1E3A5F]">System Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <p className="text-sm font-medium text-[#1E3A5F]">Tenant ID</p>
              <p className="text-sm text-muted-foreground font-mono">{tenant.id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-[#1E3A5F]">Deployment Model</p>
              <div className="flex items-center gap-2 mt-1">
                <HardDrive className="h-4 w-4 text-muted-foreground" />
                <Badge variant="outline" className={tenant.deploymentModel === "isolated" ? "bg-purple-100 text-purple-800" : "bg-teal-100 text-teal-800"}>
                  {tenant.deploymentModel === "isolated" ? "Isolated Deployment" : "Shared Deployment"}
                </Badge>
              </div>
              {tenant.deploymentModel === "isolated" && (
                <div className="mt-2 p-2 bg-purple-50 rounded text-xs text-purple-900">
                  <p className="font-medium">Isolated Infrastructure:</p>
                  {tenant.dedicatedDatabaseUrl && <p className="mt-1">• Dedicated database configured</p>}
                  {tenant.tenantPortalUrl && <p>• Tenant portal: {tenant.tenantPortalUrl}</p>}
                  {tenant.patientPortalUrl && <p>• Patient portal: {tenant.patientPortalUrl}</p>}
                </div>
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-[#1E3A5F]">Created At</p>
              <p className="text-sm text-muted-foreground">
                {safeFormat(tenant.createdAt, "PPpp")}
              </p>
            </div>
            <div>
              <p className="text-sm font-medium text-[#1E3A5F]">Last Updated</p>
              <p className="text-sm text-muted-foreground">
                {safeFormat(tenant.updatedAt, "PPpp")}
              </p>
            </div>
            {tenant.trialEndsAt && (
              <div>
                <p className="text-sm font-medium text-[#1E3A5F]">Trial Ends</p>
                <p className="text-sm text-muted-foreground">
                  {safeFormat(tenant.trialEndsAt, "PPP")}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Organizational Hierarchy */}
      {(tenant.parentTenant || (tenant.childTenants && tenant.childTenants.length > 0)) && (
        <div className="grid gap-4 md:grid-cols-2">
          {/* Parent Tenant */}
          {tenant.parentTenant && (
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F]">Parent Organization</CardTitle>
                <CardDescription>This tenant is part of a larger organization</CardDescription>
              </CardHeader>
              <CardContent>
                <Link href={`/tenants/${tenant.parentTenant.id}`}>
                  <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors border">
                    <Building2 className="h-5 w-5 text-[#FF6B35]" />
                    <div className="flex-1">
                      <p className="font-medium text-[#1E3A5F]">{tenant.parentTenant.name}</p>
                      <p className="text-sm text-muted-foreground">{tenant.parentTenant.type}</p>
                    </div>
                  </div>
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Child Tenants */}
          {tenant.childTenants && tenant.childTenants.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-[#1E3A5F]">Child Organizations</CardTitle>
                <CardDescription>
                  {tenant.childTenants.length} {tenant.childTenants.length === 1 ? "location" : "locations"}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {tenant.childTenants.slice(0, 3).map((child: any) => (
                    <Link key={child.id} href={`/tenants/${child.id}`}>
                      <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 transition-colors">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-[#1E3A5F]">{child.name}</p>
                          <p className="text-xs text-muted-foreground">{child.type}</p>
                        </div>
                      </div>
                    </Link>
                  ))}
                  {tenant.childTenants.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center pt-2">
                      +{tenant.childTenants.length - 3} more
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
