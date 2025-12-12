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
import { Loader2, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui"

interface AssignIntegrationDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  preselectedTemplateId?: string
  preselectedTenantId?: string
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
}

export function AssignIntegrationDialog({
  open,
  onOpenChange,
  onSuccess,
  preselectedTemplateId,
  preselectedTenantId,
}: AssignIntegrationDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Form state
  const [templateId, setTemplateId] = useState(preselectedTemplateId || "")
  const [tenantId, setTenantId] = useState(preselectedTenantId || "")
  const [isShared, setIsShared] = useState(false)
  const [requestsPerDay, setRequestsPerDay] = useState("")
  const [requestsPerMonth, setRequestsPerMonth] = useState("")
  const [rateLimit, setRateLimit] = useState("")
  const [enforcementPolicy, setEnforcementPolicy] = useState<"throttle" | "block" | "notify">("notify")
  
  // Data
  const [templates, setTemplates] = useState<IntegrationTemplate[]>([])
  const [tenants, setTenants] = useState<Tenant[]>([])

  // Load templates and tenants
  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open])

  const loadData = async () => {
    setIsLoading(true)
    setError(null)

    try {
      const [templatesRes, tenantsRes] = await Promise.all([
        fetch("/api/integration-templates?pageSize=1000"),
        fetch("/api/tenants?pageSize=1000"),
      ])

      if (!templatesRes.ok || !tenantsRes.ok) {
        throw new Error("Failed to load data")
      }

      const templatesData = await templatesRes.json()
      const tenantsData = await tenantsRes.json()

      // Safely filter out deprecated templates with null/undefined checks
      const templatesArray = Array.isArray(templatesData?.templates) 
        ? templatesData.templates 
        : []
      const activeTemplates = templatesArray.filter(
        (t: IntegrationTemplate) => !t.isDeprecated
      )
      setTemplates(activeTemplates)
      
      // Safely filter active tenants with null/undefined checks
      const tenantsArray = Array.isArray(tenantsData?.tenants)
        ? tenantsData.tenants
        : []
      const activeTenants = tenantsArray.filter(
        (t: Tenant) => t.status === "active" || t.status === "trial"
      )
      setTenants(activeTenants)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data")
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!templateId || !tenantId) {
      setError("Please select both a template and a tenant")
      return
    }

    setIsSubmitting(true)
    setError(null)

    try {
      const body: any = {
        templateId,
        tenantId,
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

      const response = await fetch("/api/integration-assignments", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error?.message || "Failed to assign integration")
      }

      // Success
      onSuccess?.()
      onOpenChange(false)
      resetForm()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign integration")
    } finally {
      setIsSubmitting(false)
    }
  }

  const resetForm = () => {
    if (!preselectedTemplateId) setTemplateId("")
    if (!preselectedTenantId) setTenantId("")
    setIsShared(false)
    setRequestsPerDay("")
    setRequestsPerMonth("")
    setRateLimit("")
    setEnforcementPolicy("notify")
    setError(null)
  }

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && !isSubmitting) {
      resetForm()
    }
    onOpenChange(newOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Assign Integration</DialogTitle>
          <DialogDescription>
            Assign an integration template to a tenant. The tenant admin will be able to configure it.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-2">
            <Loader2 className="h-8 w-8 animate-spin text-secondary" />
            <p className="text-sm text-muted-foreground">Loading templates and tenants...</p>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-4">
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
            <Button
              type="button"
              variant="outline"
              onClick={loadData}
              className="mt-2"
            >
              Retry
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Template Selector */}
            <div className="space-y-2">
              <Label htmlFor="template">Integration Template *</Label>
              <Select
                value={templateId}
                onValueChange={setTemplateId}
                disabled={!!preselectedTemplateId || templates.length === 0}
              >
                <SelectTrigger id="template">
                  <SelectValue placeholder={templates.length === 0 ? "No templates available" : "Select a template"} />
                </SelectTrigger>
                <SelectContent>
                  {templates.length === 0 ? (
                    <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                      No active integration templates available
                    </div>
                  ) : (
                    templates.map((template) => (
                      <SelectItem key={template.id} value={template.id}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{template.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({template.provider})
                          </span>
                          <span className="text-xs px-1.5 py-0.5 rounded bg-gray-100">
                            {template.category}
                          </span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                {templates.length === 0 
                  ? "No active integration templates are available to assign"
                  : "Select the integration template to assign"}
              </p>
            </div>

            {/* Tenant Selector */}
            <div className="space-y-2">
              <Label htmlFor="tenant">Tenant *</Label>
              <Select
                value={tenantId}
                onValueChange={setTenantId}
                disabled={!!preselectedTenantId || tenants.length === 0}
              >
                <SelectTrigger id="tenant">
                  <SelectValue placeholder={tenants.length === 0 ? "No tenants available" : "Select a tenant"} />
                </SelectTrigger>
                <SelectContent>
                  {tenants.length === 0 ? (
                    <div className="px-2 py-6 text-center text-sm text-muted-foreground">
                      No active tenants available
                    </div>
                  ) : (
                    tenants.map((tenant) => (
                      <SelectItem key={tenant.id} value={tenant.id}>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{tenant.name}</span>
                          <span className="text-xs text-muted-foreground">
                            ({tenant.type})
                          </span>
                        </div>
                      </SelectItem>
                    ))
                  )}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                {tenants.length === 0
                  ? "No active tenants are available to assign integrations to"
                  : "Select the tenant to assign this integration to"}
              </p>
            </div>

            {/* Shared Integration Toggle */}
            <div className="flex items-center justify-between space-x-2 p-4 border rounded-lg">
              <div className="space-y-0.5">
                <Label htmlFor="shared">Shared Integration</Label>
                <p className="text-sm text-muted-foreground">
                  Make this integration available to all child tenants
                </p>
              </div>
              <Switch
                id="shared"
                checked={isShared}
                onCheckedChange={setIsShared}
              />
            </div>

            {/* Usage Quota Section */}
            <div className="space-y-4 p-4 border rounded-lg">
              <div>
                <h4 className="font-medium text-sm mb-1">Usage Quotas (Optional)</h4>
                <p className="text-sm text-muted-foreground">
                  Set limits on how much this integration can be used
                </p>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="requestsPerDay">Requests Per Day</Label>
                  <Input
                    id="requestsPerDay"
                    type="number"
                    min="0"
                    placeholder="e.g., 1000"
                    value={requestsPerDay}
                    onChange={(e) => setRequestsPerDay(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="requestsPerMonth">Requests Per Month</Label>
                  <Input
                    id="requestsPerMonth"
                    type="number"
                    min="0"
                    placeholder="e.g., 30000"
                    value={requestsPerMonth}
                    onChange={(e) => setRequestsPerMonth(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="rateLimit">Rate Limit (per minute)</Label>
                  <Input
                    id="rateLimit"
                    type="number"
                    min="0"
                    placeholder="e.g., 60"
                    value={rateLimit}
                    onChange={(e) => setRateLimit(e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="enforcementPolicy">Enforcement Policy</Label>
                  <Select
                    value={enforcementPolicy}
                    onValueChange={(value: any) => setEnforcementPolicy(value)}
                  >
                    <SelectTrigger id="enforcementPolicy">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="notify">Notify Only</SelectItem>
                      <SelectItem value="throttle">Throttle Requests</SelectItem>
                      <SelectItem value="block">Block Requests</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    What happens when quota is exceeded
                  </p>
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
                disabled={isSubmitting || !templateId || !tenantId}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  "Assign Integration"
                )}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

