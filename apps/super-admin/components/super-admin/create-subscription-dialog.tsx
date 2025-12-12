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
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui"
import { Loader2 } from "lucide-react"
import { useToast } from "@/components/ui"
import { Checkbox } from "@/components/ui"

interface CreateSubscriptionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
}

export function CreateSubscriptionDialog({
  open,
  onOpenChange,
  onSuccess
}: CreateSubscriptionDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [licenseTypes, setLicenseTypes] = useState<any[]>([])
  const [selectedLicenses, setSelectedLicenses] = useState<string[]>([])
  const [isLoadingLicenses, setIsLoadingLicenses] = useState(false)
  const [licenseError, setLicenseError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    planType: "basic",
    price: 0,
    currency: "USD",
    billingCycle: "monthly",
  })

  // Load license types
  useEffect(() => {
    if (open) {
      // Fetch license types
      setIsLoadingLicenses(true)
      setLicenseError(null)
      fetch("/api/licenses/catalog")
        .then(res => res.json())
        .then(data => {
          if (data.error) {
            throw new Error(data.error.message || "Failed to load license types")
          }
          setLicenseTypes(data.licenseTypes || [])
        })
        .catch(err => {
          console.error("Failed to load license types:", err)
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
  }, [open, toast])

  const handleLicenseToggle = (licenseTypeId: string) => {
    setSelectedLicenses(prev =>
      prev.includes(licenseTypeId)
        ? prev.filter(id => id !== licenseTypeId)
        : [...prev, licenseTypeId]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)

    try {
      const response = await fetch("/api/subscription-plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          licenseTypeIds: selectedLicenses,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to create subscription plan")
      }

      toast({
        title: "Subscription plan created",
        description: "The subscription plan has been successfully created.",
      })

      // Reset form
      setFormData({
        name: "",
        description: "",
        planType: "basic",
        price: 0,
        currency: "USD",
        billingCycle: "monthly",
      })
      setSelectedLicenses([])

      onSuccess()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create subscription plan",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Subscription Plan Template</DialogTitle>
          <DialogDescription>
            Create a reusable subscription plan that can be assigned to tenants
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="space-y-4 py-4">
            {/* Basic Information */}
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-[#1E3A5F]">Plan Details</h3>

              <div className="space-y-2">
                <Label htmlFor="name">Plan Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Professional Plan, Enterprise Plan"
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Input
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description of the plan"
                />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="planType">Plan Type *</Label>
                  <Select
                    value={formData.planType}
                    onValueChange={(value: string) => setFormData({ ...formData, planType: value })}
                  >
                    <SelectTrigger id="planType">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="basic">Basic</SelectItem>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price *</Label>
                  <Input
                    id="price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="currency">Currency *</Label>
                  <Select
                    value={formData.currency}
                    onValueChange={(value: string) => setFormData({ ...formData, currency: value })}
                  >
                    <SelectTrigger id="currency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD</SelectItem>
                      <SelectItem value="EUR">EUR</SelectItem>
                      <SelectItem value="GBP">GBP</SelectItem>
                      <SelectItem value="CAD">CAD</SelectItem>
                      <SelectItem value="AUD">AUD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="billingCycle">Billing Cycle *</Label>
                <Select
                  value={formData.billingCycle}
                  onValueChange={(value: string) => setFormData({ ...formData, billingCycle: value })}
                >
                  <SelectTrigger id="billingCycle">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="annual">Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* License Selection */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="text-sm font-semibold text-[#1E3A5F]">Included Licenses</h3>
              <p className="text-sm text-muted-foreground">
                Select the licenses to include in this subscription
              </p>

              {isLoadingLicenses ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-secondary" />
                  <span className="ml-2 text-sm text-muted-foreground">Loading licenses...</span>
                </div>
              ) : licenseError ? (
                <div className="text-center py-8">
                  <p className="text-sm text-red-600 mb-2">{licenseError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setIsLoadingLicenses(true)
                      setLicenseError(null)
                      fetch("/api/licenses/catalog")
                        .then(res => res.json())
                        .then(data => {
                          if (data.error) {
                            throw new Error(data.error.message || "Failed to load license types")
                          }
                          setLicenseTypes(data.licenseTypes || [])
                        })
                        .catch(err => {
                          console.error("Failed to load license types:", err)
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
                <div className="text-center py-8">
                  <p className="text-sm text-muted-foreground">No licenses available</p>
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {licenseTypes.map((license) => (
                    <div key={license.id} className="flex items-start space-x-2 p-3 border rounded-lg">
                      <Checkbox
                        id={license.id}
                        checked={selectedLicenses.includes(license.id)}
                        onCheckedChange={() => handleLicenseToggle(license.id)}
                      />
                      <div className="flex-1">
                        <Label htmlFor={license.id} className="cursor-pointer font-medium">
                          {license.name}
                        </Label>
                        {license.description && (
                          <p className="text-xs text-muted-foreground mt-1">
                            {license.description}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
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
                  <Loader2 className="mr-2 h-4 w-4 animate-spin flex-shrink-0" />
                  <span className="truncate">Creating...</span>
                </>
              ) : (
                <span className="truncate">Create</span>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

