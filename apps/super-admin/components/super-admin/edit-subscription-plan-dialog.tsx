"use client"

import { useState, useEffect } from "react"
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  useToast,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@healthai/ui"
import { Loader2, Plus, Trash2, Globe } from "lucide-react"

interface EditSubscriptionPlanDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  plan: any | null
}

interface PricingRow {
  countryCode: string | null // null = Global
  currency: string
  price: number
}

interface LicenseQuantity {
  [licenseTypeId: string]: number
}

export function EditSubscriptionPlanDialog({
  open,
  onOpenChange,
  onSuccess,
  plan
}: EditSubscriptionPlanDialogProps) {
  const { toast } = useToast()
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Data Sources
  const [licenseTypes, setLicenseTypes] = useState<any[]>([])
  const [countries, setCountries] = useState<any[]>([])
  const [organizationTypes, setOrganizationTypes] = useState<any[]>([])

  // Selection State
  const [selectedLicenses, setSelectedLicenses] = useState<string[]>([])
  const [licenseQuantities, setLicenseQuantities] = useState<LicenseQuantity>({})

  // Loading State
  const [isLoadingLicenses, setIsLoadingLicenses] = useState(false)
  const [isLoadingCountries, setIsLoadingCountries] = useState(false)
  const [isLoadingOrgTypes, setIsLoadingOrgTypes] = useState(false)
  const [licenseError, setLicenseError] = useState<string | null>(null)

  // Form Data
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    planType: "basic",
    billingCycle: "monthly",
    organizationTypeId: null as string | null,
  })

  // Pricing State
  const [pricing, setPricing] = useState<PricingRow[]>([])

  // Load Data
  useEffect(() => {
    if (open) {
      loadLicenses();
      loadCountries();
      loadOrganizationTypes();
    }
  }, [open])

  // Initialize Form from Plan
  useEffect(() => {
    if (open && plan) {
      setFormData({
        name: plan.name || "",
        description: plan.description || "",
        planType: plan.planType || "basic",
        billingCycle: plan.billingCycle || "monthly",
        organizationTypeId: plan.organizationTypeId || null,
      });

      // Initialize Pricing
      if (plan.pricing && plan.pricing.length > 0) {
        setPricing(plan.pricing.map((p: any) => ({
          countryCode: p.countryCode,
          currency: p.currency,
          price: p.price
        })));
      } else {
        // Fallback to legacy
        setPricing([{
          countryCode: null,
          currency: plan.currency || 'USD',
          price: plan.price || 0
        }]);
      }

      // Initialize Licenses
      const ids: string[] = [];
      const qtys: LicenseQuantity = {};

      if (plan.licenseTypes) {
        plan.licenseTypes.forEach((pl: any) => {
          ids.push(pl.id);
          if (pl.quantity > 1) {
            qtys[pl.id] = pl.quantity;
          }
        });
      }
      setSelectedLicenses(ids);
      setLicenseQuantities(qtys);
    }
  }, [open, plan]);

  const loadLicenses = () => {
    setIsLoadingLicenses(true)
    setLicenseError(null)
    fetch("/api/licenses/catalog")
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error.message)
        setLicenseTypes(data.licenseTypes || [])
      })
      .catch(err => {
        console.error("Failed to load license types:", err)
        setLicenseError(err.message)
      })
      .finally(() => setIsLoadingLicenses(false))
  }

  const loadCountries = () => {
    setIsLoadingCountries(true)
    fetch("/api/master/geography/countries")
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setCountries(data);
        } else {
          setCountries(data.countries || []);
        }
      })
      .catch(err => console.error("Failed to load countries:", err))
      .finally(() => setIsLoadingCountries(false))
  }

  const loadOrganizationTypes = () => {
    setIsLoadingOrgTypes(true)
    fetch("/api/master/organization-types")
      .then(res => res.json())
      .then(data => {
        setOrganizationTypes(data || []);
      })
      .catch(err => console.error("Failed to load organization types:", err))
      .finally(() => setIsLoadingOrgTypes(false))
  }

  const handleLicenseToggle = (licenseTypeId: string, hasQuantity: boolean) => {
    setSelectedLicenses(prev => {
      const isSelected = prev.includes(licenseTypeId);
      if (isSelected) {
        // Remove
        const newQuantities = { ...licenseQuantities };
        delete newQuantities[licenseTypeId];
        setLicenseQuantities(newQuantities);
        return prev.filter(id => id !== licenseTypeId);
      } else {
        // Add
        if (hasQuantity) {
          setLicenseQuantities(prevQ => ({ ...prevQ, [licenseTypeId]: 1 }));
        }
        return [...prev, licenseTypeId];
      }
    })
  }

  const handleQuantityChange = (licenseTypeId: string, qty: number) => {
    if (qty < 1) return;
    setLicenseQuantities(prev => ({ ...prev, [licenseTypeId]: qty }));
  }

  const handleAddPricing = () => {
    setPricing([...pricing, { countryCode: '', currency: 'USD', price: 0 }]);
  }

  const handleRemovePricing = (index: number) => {
    setPricing(pricing.filter((_, i) => i !== index));
  }

  const updatePricing = (index: number, field: keyof PricingRow, value: any) => {
    const newPricing = [...pricing];
    newPricing[index] = { ...newPricing[index], [field]: value };
    if (field === 'countryCode') {
      const country = countries.find(c => c.code === value);
      if (country) {
        newPricing[index].currency = country.currency;
      }
    }
    setPricing(newPricing);
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!plan) return

    setIsSubmitting(true)

    try {
      if (pricing.some(p => p.price < 0)) {
        throw new Error("Price cannot be negative");
      }

      const payload = {
        ...formData,
        organizationTypeId: formData.organizationTypeId || null,
        pricing: pricing.map(p => ({
          countryCode: p.countryCode === '' ? null : p.countryCode,
          currency: p.currency,
          price: p.price
        })),
        licenses: selectedLicenses.map(id => ({
          licenseTypeId: id,
          quantity: licenseQuantities[id] || 1
        })),
        // Legacy Fallback
        price: pricing[0]?.price || 0,
        currency: pricing[0]?.currency || 'USD'
      };

      const response = await fetch(`/api/subscription-plans/${plan.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to update subscription plan")
      }

      toast({
        title: "Subscription plan updated",
        description: "The subscription plan has been successfully updated.",
      })

      onSuccess()
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to update subscription plan",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Group Licenses
  const modules = licenseTypes.filter(l => l.category === 'module');
  const features = licenseTypes.filter(l => l.category === 'feature');
  const capacity = licenseTypes.filter(l => l.category === 'capacity' || l.hasQuantity);

  if (!plan) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Subscription Plan</DialogTitle>
          <DialogDescription>
            Update the subscription plan details and capabilities.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <Tabs defaultValue="details" className="w-full py-4">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="details">Details & Pricing</TabsTrigger>
              <TabsTrigger value="licenses">Capabilities & Licenses</TabsTrigger>
            </TabsList>

            <TabsContent value="details" className="space-y-4 mt-4">
              {/* Basic Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="name">Plan Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>

                {/* Organization Type */}
                <div className="space-y-2 col-span-2">
                  <Label htmlFor="organizationType">Organization Type</Label>
                  <Select
                    value={formData.organizationTypeId || 'global'}
                    onValueChange={(value) => setFormData({ ...formData, organizationTypeId: value === 'global' ? null : value })}
                    disabled={isLoadingOrgTypes}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={isLoadingOrgTypes ? "Loading..." : "Select organization type"} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="global">Global (All Organization Types)</SelectItem>
                      {organizationTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Leave as "Global" to make this plan available to all organization types, or select a specific type to restrict it.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="planType">Plan Type</Label>
                  <Select
                    value={formData.planType}
                    onValueChange={(value) => setFormData({ ...formData, planType: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="free">Free</SelectItem>
                      <SelectItem value="basic">Basic</SelectItem>
                      <SelectItem value="professional">Professional</SelectItem>
                      <SelectItem value="enterprise">Enterprise</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="billingCycle">Billing Cycle</Label>
                  <Select
                    value={formData.billingCycle}
                    onValueChange={(value) => setFormData({ ...formData, billingCycle: value })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="annual">Annual</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Regional Pricing */}
              <div className="border rounded-lg p-4 bg-gray-50/50">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-base font-medium flex items-center gap-2">
                    <Globe className="w-4 h-4" /> Regional Pricing
                  </Label>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddPricing}>
                    <Plus className="w-4 h-4 mr-2" /> Add Region
                  </Button>
                </div>

                <div className="space-y-3">
                  {pricing.map((row, index) => (
                    <div key={index} className="flex items-center gap-3">
                      <div className="flex-1">
                        <Select
                          value={row.countryCode || 'global'}
                          onValueChange={(val) => updatePricing(index, 'countryCode', val === 'global' ? null : val)}
                        >
                          <SelectTrigger className="bg-white">
                            <SelectValue placeholder="Region" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="global">Global (Default)</SelectItem>
                            {countries.map(c => (
                              <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="w-24">
                        <Input
                          value={row.currency}
                          readOnly
                          className="bg-gray-100"
                          placeholder="Currency"
                        />
                      </div>
                      <div className="w-32">
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          value={row.price}
                          onChange={(e) => updatePricing(index, 'price', parseFloat(e.target.value))}
                          placeholder="Price"
                          className="bg-white"
                        />
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => handleRemovePricing(index)}
                        disabled={pricing.length === 1}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="licenses" className="space-y-6 mt-4">
              {isLoadingLicenses && (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin" /></div>
              )}

              {/* Modules */}
              {!isLoadingLicenses && modules.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Modules</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {modules.map(l => (
                      <div key={l.id} className="flex items-center space-x-2 border p-3 rounded bg-white">
                        <Checkbox
                          id={l.id}
                          checked={selectedLicenses.includes(l.id)}
                          onCheckedChange={() => handleLicenseToggle(l.id, false)}
                        />
                        <Label htmlFor={l.id} className="cursor-pointer">{l.name}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Features */}
              {!isLoadingLicenses && features.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Features</Label>
                  <div className="grid grid-cols-2 gap-3">
                    {features.map(l => (
                      <div key={l.id} className="flex items-center space-x-2 border p-3 rounded bg-white">
                        <Checkbox
                          id={l.id}
                          checked={selectedLicenses.includes(l.id)}
                          onCheckedChange={() => handleLicenseToggle(l.id, false)}
                        />
                        <Label htmlFor={l.id} className="cursor-pointer">{l.name}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Capacity */}
              {!isLoadingLicenses && capacity.length > 0 && (
                <div className="space-y-3">
                  <Label className="text-base font-semibold">Capacity & Limits</Label>
                  <div className="space-y-3">
                    {capacity.map(l => {
                      const isSelected = selectedLicenses.includes(l.id);
                      return (
                        <div key={l.id} className="flex items-center gap-4 border p-3 rounded bg-white">
                          <Checkbox
                            id={l.id}
                            checked={isSelected}
                            onCheckedChange={() => handleLicenseToggle(l.id, true)}
                          />
                          <div className="flex-1">
                            <Label htmlFor={l.id} className="cursor-pointer font-medium">{l.name}</Label>
                            <p className="text-xs text-muted-foreground">{l.description}</p>
                          </div>
                          {isSelected && (
                            <div className="flex items-center gap-2">
                              <Label className="text-xs whitespace-nowrap">Limit:</Label>
                              <Input
                                type="number"
                                className="w-24 h-8"
                                min="1"
                                value={licenseQuantities[l.id] ||
                                  (plan.licenseTypes?.find((p: any) => p.id === l.id)?.quantity) || 1
                                }
                                onChange={(e) => handleQuantityChange(l.id, parseInt(e.target.value))}
                              />
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <DialogFooter className="mt-6">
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
                  Updating...
                </>
              ) : "Update Plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
