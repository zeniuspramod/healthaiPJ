"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Switch } from "@/components/ui"
import { Checkbox } from "@/components/ui"
import { RadioGroup, RadioGroupItem } from "@/components/ui"
import { Loader2, AlertCircle, Users, Building2, Stethoscope, CheckCircle, XCircle, AlertTriangle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui"
import { Badge } from "@/components/ui"
import { ScrollArea } from "@/components/ui"

interface BulkAssignIntegrationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
}

interface IntegrationTemplate {
  id: string
  name: string
  provider: string
  category: string
  isDeprecated: boolean
}

interface Tenant {
  id: string
  name: string
  type: string
  status: string
  specialties?: Array<{ id: string; name: string }>
}

interface Specialty {
  id: string
  name: string
  isActive: boolean
}

interface BulkAssignmentResult {
  successful: Array<{ assignmentId: string; templateId: string; tenantId: string }>
  skipped: Array<{ templateId: string; tenantId: string; reason: string }>
  failed: Array<{ templateId: string; tenantId: string; error: string }>
}

export function BulkAssignIntegrationDialog({
  open,
  onOpenChange,
  onSuccess,
}: BulkAssignIntegrationDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [result, setResult] = useState<BulkAssignmentResult | null>(null)
  
  // Form state
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([])
  const [selectionMode, setSelectionMode] = useState<"individual" | "organizationType" | "specialty">("individual")
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([])
  const [selectedOrganizationType, setSelectedOrganizationType] = useState<string>("")
  const [selectedSpecialtyId, setSelectedSpecialtyId] = useState<string>("")
  const [excludedTenantIds, setExcludedTenantIds] = useState<string[]>([])
  const [isShared, setIsShared] = useState(false)
  const [requestsPerDay, setRequestsPerDay] = useState("")
  const [requestsPerMonth, setRequestsPerMonth] = useState("")
  const [rateLimit, setRateLimit] = useState("")
  const [enforcementPolicy, setEnforcementPolicy] = useState<"throttle" | "block" | "notify">("notify")
  
  // Data
  const [templates, setTemplates] = useState<IntegrationTemplate[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])
  const [specialties, setSpecialties] = useState<Specialty[]>([])
  const [affectedTenants, setAffectedTenants] = useState<Tenant[]>([])

  // Load data
  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open])

  // Calculate affected tenants
  useEffect(() => {
    calculateAffectedTenants()
  }, [selectionMode, selectedTenantIds, selectedOrganizationType, selectedSpecialtyId, excludedTenantIds, tenants])

  const loadData = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const [templatesRes, tenantsRes, specialtiesRes] = await Promise.all([
        fetch("/api/integration-templates?pageSize=1000"),
        fetch("/api/tenants?pageSize=1000"),
        fetch("/api/specialties"),
      ])

      if (!templatesRes.ok || !tenantsRes.ok || !specialtiesRes.ok) {
        throw new Error("Failed to load data")
      }

      const templatesData = await templatesRes.json()
      const tenantsData = await tenantsRes.json()
      const specialtiesData = await specialtiesRes.json()

      // Filter out deprecated templates
      const activeTemplates = templatesData.templates.filter(
        (t: IntegrationTemplate) => !t.isDeprecated
      )
      setTemplates(activeTemplates)
      
      // Filter active tenants
      const activeTenants = tenantsData.tenants.filter(
        (t: Tenant) => t.status === "active" || t.status === "trial"
      )
      setTenants(activeTenants)
      
      setSpecialties(specialtiesData.specialties || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const calculateAffectedTenants = () => {
    let affected: Tenant[] = []

    if (selectionMode === "individual") {
      affected = tenants.filter((t) => selectedTenantIds.includes(t.id))
    } else if (selectionMode === "organizationType" && selectedOrganizationType) {
      affected = tenants.filter((t) => t.type === selectedOrganizationType)
    } else if (selectionMode === "specialty" && selectedSpecialtyId) {
      affected = tenants.filter((t) =>
        t.specialties?.some((s) => s.id === selectedSpecialtyId)
      )
    }

    // Remove excluded tenants
    affected = affected.filter((t) => !excludedTenantIds.includes(t.id))

    setAffectedTenants(affected)
  }

  const toggleTemplateSelection = (templateId: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(templateId)
        ? prev.filter((id) => id !== templateId)
        : [...prev, templateId]
    )
  }

  const toggleTenantSelection = (tenantId: string) => {
    setSelectedTenantIds((prev) =>
      prev.includes(tenantId)
        ? prev.filter((id) => id !== tenantId)
        : [...prev, tenantId]
    )
  }

  const toggleExclusion = (tenantId: string) => {
    setExcludedTenantIds((prev) =>
      prev.includes(tenantId)
        ? prev.filter((id) => id !== tenantId)
        : [...prev, tenantId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (selectedTemplateIds.length === 0) {
      setError("Please select at least one template")
      return
    }

    if (affectedTenants.length === 0) {
      setError("No tenants will be affected by this assignment")
      return
    }

    setIsSubmitting(true)
    setError(null)
    setResult(null)

    try {
      const body: any = {
        templateIds: selectedTemplateIds,
        tenantIds: affectedTenants.map((t) => t.id),
        isShared,
      }

      // Add usage quota if any values are set
      if (requestsPerDay || requestsPerMonth || rateLimit) {
        body.usageQuota = {
          enforcementPolicy,
        }
        
        if (requestsPerDay) {
          body.usageQuota.requestsPerDay = parseInt(requestsPerDay)
        }
        if (requestsPerMonth) {
          body.usageQuota.requestsPerMonth = parseInt(requestsPerMonth)
        }
        if (rateLimit) {
          body.usageQuota.rateLimit = parseInt(rateLimit)
        }
      }

      const response = await fetch("/api/integration-assignments/bulk", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || "Failed to perform bulk assignment")
      }

      const resultData: BulkAssignmentResult = await response.json()
      setResult(resultData)
      
      // If all successful, close dialog and call onSuccess
      if (resultData.failed.length === 0 && resultData.skipped.length === 0) {
        setTimeout(() => {
          onSuccess?.()
          onOpenChange(false)
          resetForm()
        }, 2000)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to perform bulk assignment")
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    setSelectedTemplateIds([])
    setSelectionMode("individual")
    setSelectedTenantIds([])
    setSelectedOrganizationType("")
    setSelectedSpecialtyId("")
    setExcludedTenantIds([])
    setIsShared(false)
    setRequestsPerDay("")
    setRequestsPerMonth("")
    setRateLimit("")
    setEnforcementPolicy("notify")
    setError(null)
    setResult(null)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isSubmitting) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Bulk Assign Integrations</DialogTitle>
          <DialogDescription>
            Assign multiple integration templates to multiple tenants at once
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-secondary" />
          </div>
        ) : result ? (
          <div className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="p-4 border rounded-lg bg-green-50">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                  <span className="font-medium text-green-900">Successful</span>
                </div>
                <p className="text-2xl font-bold text-green-900">{result.successful.length}</p>
              </div>
              
              <div className="p-4 border rounded-lg bg-yellow-50">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  <span className="font-medium text-yellow-900">Skipped</span>
                </div>
                <p className="text-2xl font-bold text-yellow-900">{result.skipped.length}</p>
              </div>
              
              <div className="p-4 border rounded-lg bg-red-50">
                <div className="flex items-center gap-2 mb-2">
                  <XCircle className="h-5 w-5 text-red-600" />
                  <span className="font-medium text-red-900">Failed</span>
                </div>
                <p className="text-2xl font-bold text-red-900">{result.failed.length}</p>
              </div>
            </div>

            {(result.skipped.length > 0 || result.failed.length > 0) && (
              <ScrollArea className="h-[200px] border rounded-lg p-4">
                {result.skipped.length > 0 && (
                  <div className="mb-4">
                    <h4 className="font-medium text-sm mb-2 text-yellow-900">Skipped Assignments:</h4>
                    <div className="space-y-1">
                      {result.skipped.slice(0, 10).map((item, idx) => (
                        <p key={idx} className="text-xs text-muted-foreground">
                          {item.reason}
                        </p>
                      ))}
                      {result.skipped.length > 10 && (
                        <p className="text-xs text-muted-foreground italic">
                          +{result.skipped.length - 10} more...
                        </p>
                      )}
                    </div>
                  </div>
                )}
                
                {result.failed.length > 0 && (
                  <div>
                    <h4 className="font-medium text-sm mb-2 text-red-900">Failed Assignments:</h4>
                    <div className="space-y-1">
                      {result.failed.slice(0, 10).map((item, idx) => (
                        <p key={idx} className="text-xs text-red-600">
                          {item.error}
                        </p>
                      ))}
                      {result.failed.length > 10 && (
                        <p className="text-xs text-red-600 italic">
                          +{result.failed.length - 10} more...
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </ScrollArea>
            )}

            <DialogFooter>
              <Button
                onClick={() => {
                  onSuccess?.()
                  onOpenChange(false)
                  resetForm()
                }}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {/* Template Multi-Selector */}
            <div className="space-y-2">
              <Label>Integration Templates *</Label>
              <div className="border rounded-lg p-4 max-h-[200px] overflow-y-auto space-y-2">
                {templates.map((template) => (
                  <div key={template.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`template-${template.id}`}
                      checked={selectedTemplateIds.includes(template.id)}
                      onCheckedChange={() => toggleTemplateSelection(template.id)}
                    />
                    <label
                      htmlFor={`template-${template.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <span>{template.name}</span>
                        <span className="text-xs text-muted-foreground">({template.provider})</span>
                        <Badge variant="outline" className="text-xs">{template.category}</Badge>
                      </div>
                    </label>
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Selected: {selectedTemplateIds.length} template{selectedTemplateIds.length !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Tenant Selection Mode */}
            <div className="space-y-4">
              <Label>Tenant Selection</Label>
              <RadioGroup value={selectionMode} onValueChange={(value: any) => setSelectionMode(value)}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="individual" id="individual" />
                  <Label htmlFor="individual" className="font-normal cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4" />
                      <span>Select individual tenants</span>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="organizationType" id="organizationType" />
                  <Label htmlFor="organizationType" className="font-normal cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4" />
                      <span>All tenants of organization type</span>
                    </div>
                  </Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="specialty" id="specialty" />
                  <Label htmlFor="specialty" className="font-normal cursor-pointer">
                    <div className="flex items-center gap-2">
                      <Stethoscope className="h-4 w-4" />
                      <span>All tenants with specialty</span>
                    </div>
                  </Label>
                </div>
              </RadioGroup>

              {/* Individual Tenant Selection */}
              {selectionMode === "individual" && (
                <div className="border rounded-lg p-4 max-h-[200px] overflow-y-auto space-y-2">
                  {tenants.map((tenant) => (
                    <div key={tenant.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`tenant-${tenant.id}`}
                        checked={selectedTenantIds.includes(tenant.id)}
                        onCheckedChange={() => toggleTenantSelection(tenant.id)}
                      />
                      <label
                        htmlFor={`tenant-${tenant.id}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <span>{tenant.name}</span>
                          <span className="text-xs text-muted-foreground">({tenant.type})</span>
                        </div>
                      </label>
                    </div>
                  ))}
                </div>
              )}

              {/* Organization Type Selection */}
              {selectionMode === "organizationType" && (
                <Select value={selectedOrganizationType} onValueChange={setSelectedOrganizationType}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select organization type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hospital">Hospital</SelectItem>
                    <SelectItem value="clinic">Clinic</SelectItem>
                    <SelectItem value="practice">Practice</SelectItem>
                  </SelectContent>
                </Select>
              )}

              {/* Specialty Selection */}
              {selectionMode === "specialty" && (
                <Select value={selectedSpecialtyId} onValueChange={setSelectedSpecialtyId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select specialty" />
                  </SelectTrigger>
                  <SelectContent>
                    {specialties.map((specialty) => (
                      <SelectItem key={specialty.id} value={specialty.id}>
                        {specialty.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Exclusion List */}
            {affectedTenants.length > 0 && (
              <div className="space-y-2">
                <Label>Exclusion List (Optional)</Label>
                <div className="border rounded-lg p-4 max-h-[150px] overflow-y-auto space-y-2">
                  {affectedTenants.map((tenant) => (
                    <div key={tenant.id} className="flex items-center space-x-2">
                      <Checkbox
                        id={`exclude-${tenant.id}`}
                        checked={excludedTenantIds.includes(tenant.id)}
                        onCheckedChange={() => toggleExclusion(tenant.id)}
                      />
                      <label
                        htmlFor={`exclude-${tenant.id}`}
                        className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex-1 cursor-pointer"
                      >
                        {tenant.name}
                      </label>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Preview Affected Tenants */}
            <div className="p-4 border rounded-lg bg-blue-50">
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-5 w-5 text-blue-600" />
                <span className="font-medium text-blue-900">Affected Tenants</span>
              </div>
              <p className="text-2xl font-bold text-blue-900">{affectedTenants.length}</p>
              <p className="text-sm text-blue-700 mt-1">
                {selectedTemplateIds.length} template{selectedTemplateIds.length !== 1 ? "s" : ""} will be assigned to{" "}
                {affectedTenants.length} tenant{affectedTenants.length !== 1 ? "s" : ""}
              </p>
            </div>

            {/* Shared Integration Toggle */}
            <div className="flex items-center justify-between space-x-2 p-4 border rounded-lg">
              <div className="space-y-0.5">
                <Label htmlFor="shared-bulk">Shared Integration</Label>
                <p className="text-sm text-muted-foreground">
                  Make these integrations available to child tenants
                </p>
              </div>
              <Switch
                id="shared-bulk"
                checked={isShared}
                onCheckedChange={setIsShared}
              />
            </div>

            {/* Usage Quota Section */}
            <div className="space-y-4 p-4 border rounded-lg">
              <div>
                <h4 className="font-medium text-sm mb-1">Usage Quotas (Optional)</h4>
                <p className="text-sm text-muted-foreground">
                  Set limits for all assignments
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="bulk-requestsPerDay">Requests Per Day</Label>
                  <Input
                    id="bulk-requestsPerDay"
                    type="number"
                    min="0"
                    placeholder="e.g., 1000"
                    value={requestsPerDay}
                    onChange={(e) => setRequestsPerDay(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bulk-requestsPerMonth">Requests Per Month</Label>
                  <Input
                    id="bulk-requestsPerMonth"
                    type="number"
                    min="0"
                    placeholder="e.g., 30000"
                    value={requestsPerMonth}
                    onChange={(e) => setRequestsPerMonth(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bulk-rateLimit">Rate Limit (per minute)</Label>
                  <Input
                    id="bulk-rateLimit"
                    type="number"
                    min="0"
                    placeholder="e.g., 60"
                    value={rateLimit}
                    onChange={(e) => setRateLimit(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bulk-enforcementPolicy">Enforcement Policy</Label>
                  <Select
                    value={enforcementPolicy}
                    onValueChange={(value: any) => setEnforcementPolicy(value)}
                  >
                    <SelectTrigger id="bulk-enforcementPolicy">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="notify">Notify Only</SelectItem>
                      <SelectItem value="throttle">Throttle Requests</SelectItem>
                      <SelectItem value="block">Block Requests</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || selectedTemplateIds.length === 0 || affectedTenants.length === 0}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  `Assign to ${affectedTenants.length} Tenant${affectedTenants.length !== 1 ? "s" : ""}`
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

