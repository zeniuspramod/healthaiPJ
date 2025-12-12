"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Loader2, Key, Building2 } from "lucide-react"
import { useTenants } from "@/lib/hooks/use-tenants"
import { useToast } from "@/components/ui"

interface AssignLicenseDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  licenseType?: any
  preselectedTenantId?: string
  onSuccess: () => void
}

export function AssignLicenseDialog({
  open,
  onOpenChange,
  licenseType,
  preselectedTenantId,
  onSuccess,
}: AssignLicenseDialogProps) {
  const [tenantId, setTenantId] = useState(preselectedTenantId || "")
  const [selectedLicenseTypeId, setSelectedLicenseTypeId] = useState(licenseType?.id || "")
  const [quantity, setQuantity] = useState("1")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [licenseTypes, setLicenseTypes] = useState<any[]>([])
  const [isLoadingLicenses, setIsLoadingLicenses] = useState(false)
  const [licenseError, setLicenseError] = useState<string | null>(null)
  const { toast } = useToast()
  const { tenants } = useTenants({ status: "active" })

  // Fetch license types if not provided
  useEffect(() => {
    if (open && !licenseType) {
      setIsLoadingLicenses(true)
      setLicenseError(null)
      fetch('/api/licenses/catalog')
        .then(res => res.json())
        .then(data => {
          if (data.error) {
            throw new Error(data.error.message || "Failed to load license types")
          }
          setLicenseTypes(data.licenseTypes || [])
        })
        .catch(err => {
          console.error('Failed to fetch license types:', err)
          const errorMessage = err instanceof Error ? err.message : "Failed to load license types"
          setLicenseError(errorMessage)
          toast({
            title: "Error",
            description: errorMessage,
            variant: "destructive",
          })
        })
        .finally(() => {
          setIsLoadingLicenses(false)
        })
    }
  }, [open, licenseType, toast])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!tenantId) {
      toast({
        title: "Validation Error",
        description: "Please select a tenant",
        variant: "destructive",
      })
      return
    }

    const licenseTypeToUse = licenseType || licenseTypes.find(lt => lt.id === selectedLicenseTypeId)
    
    if (!licenseTypeToUse) {
      toast({
        title: "Validation Error",
        description: "Please select a license type",
        variant: "destructive",
      })
      return
    }

    // Validate quantity for quantity-based licenses
    if (licenseTypeToUse.hasQuantity) {
      const quantityNum = parseInt(quantity)
      if (isNaN(quantityNum) || quantityNum < 1) {
        toast({
          title: "Validation Error",
          description: "Please enter a valid quantity (positive integer)",
          variant: "destructive",
        })
        return
      }
    }

    setIsSubmitting(true)

    try {
      const response = await fetch("/api/licenses/assign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          licenseTypeKey: licenseTypeToUse.key,
          quantity: licenseTypeToUse.hasQuantity ? parseInt(quantity) : undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error?.message || "Failed to assign license")
      }

      toast({
        title: "License Assigned",
        description: `Successfully assigned ${licenseTypeToUse.name} to tenant`,
      })

      setTenantId(preselectedTenantId || "")
      setSelectedLicenseTypeId("")
      setQuantity("1")
      onSuccess()
    } catch (error) {
      console.error("Error assigning license:", error)
      toast({
        title: "Assignment Failed",
        description: error instanceof Error ? error.message : "Failed to assign license",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-[#1E3A5F]">
            <Key className="h-5 w-5 text-secondary" />
            Assign License
          </DialogTitle>
          <DialogDescription>
            {licenseType ? `Assign ${licenseType.name} license to a tenant` : 'Assign a license to a tenant'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!preselectedTenantId && (
            <div className="space-y-2">
              <Label htmlFor="tenant">Tenant *</Label>
              <Select value={tenantId} onValueChange={setTenantId}>
                <SelectTrigger id="tenant">
                  <SelectValue placeholder="Select a tenant" />
                </SelectTrigger>
                <SelectContent>
                  {tenants.map((tenant: any) => (
                    <SelectItem key={tenant.id} value={tenant.id}>
                      <div className="flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-muted-foreground" />
                        <span>{tenant.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {!licenseType && (
            <div className="space-y-2">
              <Label htmlFor="licenseType">License Type *</Label>
              {isLoadingLicenses ? (
                <div className="flex items-center justify-center py-4 border rounded-md">
                  <Loader2 className="h-4 w-4 animate-spin text-secondary mr-2" />
                  <span className="text-sm text-muted-foreground">Loading licenses...</span>
                </div>
              ) : licenseError ? (
                <div className="text-center py-4 border rounded-md">
                  <p className="text-sm text-red-600 mb-2">{licenseError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsLoadingLicenses(true)
                      setLicenseError(null)
                      fetch('/api/licenses/catalog')
                        .then(res => res.json())
                        .then(data => {
                          if (data.error) {
                            throw new Error(data.error.message || "Failed to load license types")
                          }
                          setLicenseTypes(data.licenseTypes || [])
                        })
                        .catch(err => {
                          console.error('Failed to fetch license types:', err)
                          setLicenseError(err instanceof Error ? err.message : "Failed to load license types")
                        })
                        .finally(() => {
                          setIsLoadingLicenses(false)
                        })
                    }}
                  >
                    Retry
                  </Button>
                </div>
              ) : licenseTypes.length === 0 ? (
                <div className="text-center py-4 border rounded-md">
                  <p className="text-sm text-muted-foreground">No licenses available</p>
                </div>
              ) : (
                <Select value={selectedLicenseTypeId} onValueChange={setSelectedLicenseTypeId}>
                  <SelectTrigger id="licenseType">
                    <SelectValue placeholder="Select a license type" />
                  </SelectTrigger>
                  <SelectContent>
                    {licenseTypes.map((lt: any) => (
                      <SelectItem key={lt.id} value={lt.id}>
                        {lt.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          )}

          {(() => {
            const selectedLicense = licenseType || licenseTypes.find(lt => lt.id === selectedLicenseTypeId)
            if (selectedLicense?.hasQuantity) {
              return (
                <div className="space-y-2">
                  <Label htmlFor="quantity">Quantity *</Label>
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
                    Number of {selectedLicense.name} licenses to assign
                  </p>
                </div>
              )
            }
            return null
          })()}

          {licenseType && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-900">
                <strong>License:</strong> {licenseType.name}
              </p>
              <p className="text-sm text-blue-900 mt-1">
                <strong>Category:</strong> {licenseType.category}
              </p>
              {licenseType.description && (
                <p className="text-sm text-blue-700 mt-2">
                  {licenseType.description}
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Assigning...
                </>
              ) : (
                "Assign License"
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

