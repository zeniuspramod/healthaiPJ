"use client"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Checkbox } from "@/components/ui"
import { Loader2, Package, Building2, AlertCircle, CheckCircle2 } from "lucide-react"
import { useTenants } from "@/lib/hooks/use-tenants"
import { useToast } from "@/components/ui"
import { ScrollArea } from "@/components/ui"

interface BulkAssignLicenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  licenseType: any
  onSuccess: () => void
}

export function BulkAssignLicenseDialog({
  open,
  onOpenChange,
  licenseType,
  onSuccess,
}: BulkAssignLicenseDialogProps) {
  const [selectedTenantIds, setSelectedTenantIds] = useState<string[]>([])
  const [quantity, setQuantity] = useState("1")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [result, setResult] = useState<any>(null)
  const { toast } = useToast()
  const { tenants } = useTenants({ status: "active" })

  const handleTenantToggle = (tenantId: string) => {
    setSelectedTenantIds((prev) =>
      prev.includes(tenantId)
        ? prev.filter((id) => id !== tenantId)
        : [...prev, tenantId]
    )
  }

  const handleSelectAll = () => {
    if (selectedTenantIds.length === tenants.length) {
      setSelectedTenantIds([])
    } else {
      setSelectedTenantIds(tenants.map((t: any) => t.id))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (selectedTenantIds.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one tenant",
        variant: "destructive",
      })
      return
    }

    setIsSubmitting(true)
    setResult(null)

    try {
      const response = await fetch("/api/licenses/bulk-assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantIds: selectedTenantIds,
          licenseTypeKey: licenseType.key,
          quantity: licenseType.hasQuantity ? parseInt(quantity) : undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to bulk assign licenses")
      }

      setResult(data)

      toast({
        title: "Bulk Assignment Complete",
        description: `Successfully assigned to ${data.successful.length} tenant(s)`,
      })

      if (data.failed.length === 0) {
        setTimeout(() => {
          setSelectedTenantIds([])
          setQuantity("1")
          setResult(null)
          onSuccess()
        }, 2000)
      }
    } catch (error) {
      console.error("Error bulk assigning licenses:", error)
      toast({
        title: "Bulk Assignment Failed",
        description: error instanceof Error ? error.message : "Failed to bulk assign licenses",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setSelectedTenantIds([])
    setQuantity("1")
    setResult(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1E3A5F]">
            <Package className="h-5 w-5 text-secondary" />
            Bulk Assign License
          </DialogTitle>
          <DialogDescription>
            Assign {licenseType?.name} license to multiple tenants at once
          </DialogDescription>
        </DialogHeader>

        {result ? (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-green-600 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-green-900">
                    {result.successful.length} Successful
                  </h3>
                  <p className="text-sm text-green-700 mt-1">
                    Licenses assigned successfully to {result.successful.length} tenant(s)
                  </p>
                </div>
              </div>
            </div>

            {result.failed.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-red-600 mt-0.5" />
                  <div className="flex-1">
                    <h3 className="font-semibold text-red-900">
                      {result.failed.length} Failed
                    </h3>
                    <ScrollArea className="h-32 mt-2">
                      <div className="space-y-2">
                        {result.failed.map((failure: any, index: number) => (
                          <div key={index} className="text-sm text-red-700">
                            <strong>{failure.tenantId}:</strong> {failure.error}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end">
              <Button onClick={handleClose} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                Close
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {licenseType?.hasQuantity && (
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity per Tenant *</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Number of {licenseType.name} licenses to assign to each tenant
                </p>
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Select Tenants *</Label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleSelectAll}
                  className="text-secondary hover:text-secondary/90"
                >
                  {selectedTenantIds.length === tenants.length ? "Deselect All" : "Select All"}
                </Button>
              </div>
              <ScrollArea className="h-64 border rounded-lg p-4">
                <div className="space-y-3">
                  {tenants.map((tenant: any) => (
                    <div key={tenant.id} className="flex items-center space-x-3">
                      <Checkbox
                        id={tenant.id}
                        checked={selectedTenantIds.includes(tenant.id)}
                        onCheckedChange={() => handleTenantToggle(tenant.id)}
                      />
                      <label
                        htmlFor={tenant.id}
                        className="flex items-center gap-2 flex-1 cursor-pointer"
                      >
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{tenant.name}</p>
                          <p className="text-xs text-muted-foreground">{tenant.type}</p>
                        </div>
                      </label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
              <p className="text-xs text-muted-foreground">
                {selectedTenantIds.length} tenant(s) selected
              </p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-900">
                <strong>License:</strong> {licenseType?.name}
              </p>
              <p className="text-sm text-blue-900 mt-1">
                <strong>Category:</strong> {licenseType?.category}
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || selectedTenantIds.length === 0}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  `Assign to ${selectedTenantIds.length} Tenant(s)`
                )}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

