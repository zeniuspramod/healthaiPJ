"use client";

/**
 * Hospital Config Form Component
 * Location: apps/hospital/components/hospital-config/hospital-config-form.tsx
 * Requirements: 8.1-8.11, 11.1-11.10
 *
 * Comprehensive form for hospital configuration with sections:
 * - Branding (name, logo, legal name)
 * - Contact (address, phone, email, GSTIN)
 * - Operations (hours, appointment duration)
 * - Facilities (checkboxes for capabilities)
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Separator,
} from "@healthai/ui";
import {
  Loader2,
  Save,
  Building2,
  Phone,
  Clock,
  Settings2,
} from "lucide-react";
import {
  useHospitalConfig,
  updateHospitalConfig,
} from "@/lib/hooks/use-hospital-config";
import {
  updateHospitalConfigRequestSchema,
  type UpdateHospitalConfigRequest,
} from "@/services/hospital-config";

// =============================================================================
// COMPONENT
// =============================================================================

export function HospitalConfigForm() {
  const { config, isLoading, mutate } = useHospitalConfig();
  const [isSaving, setIsSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("branding");

  const form = useForm<UpdateHospitalConfigRequest>({
    resolver: zodResolver(updateHospitalConfigRequestSchema),
    values: config
      ? {
          tenantName: config.tenantName,
          legalName: config.legalName,
          logoUrl: config.logoUrl,
          addressLine1: config.addressLine1,
          addressLine2: config.addressLine2,
          city: config.city,
          state: config.state,
          postalCode: config.postalCode,
          phone: config.phone,
          email: config.email,
          gstin: config.gstin,
          timezone: config.timezone as "Asia/Kolkata" | "UTC",
          workingHoursStart: config.workingHoursStart,
          workingHoursEnd: config.workingHoursEnd,
          appointmentDuration: config.appointmentDuration,
          currency: config.currency as "INR" | "USD",
          dateFormat: config.dateFormat as
            | "DD/MM/YYYY"
            | "MM/DD/YYYY"
            | "YYYY-MM-DD",
          primaryLanguage: config.primaryLanguage,
          hospitalType: config.hospitalType as
            | "general"
            | "specialty"
            | "multi-specialty"
            | "teaching"
            | null,
          bedCapacity: config.bedCapacity,
          hasEmergency: config.hasEmergency,
          hasICU: config.hasICU,
          hasNICU: config.hasNICU,
          hasPICU: config.hasPICU,
          hasOperationTheater: config.hasOperationTheater,
          hasLaboratory: config.hasLaboratory,
          hasPharmacy: config.hasPharmacy,
          hasRadiology: config.hasRadiology,
        }
      : undefined,
  });

  const onSubmit = async (data: UpdateHospitalConfigRequest) => {
    setIsSaving(true);
    try {
      await updateHospitalConfig(data);
      await mutate();
    } catch (error) {
      console.error("Failed to update config:", error);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="branding" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Branding
          </TabsTrigger>
          <TabsTrigger value="contact" className="flex items-center gap-2">
            <Phone className="h-4 w-4" />
            Contact
          </TabsTrigger>
          <TabsTrigger value="operations" className="flex items-center gap-2">
            <Clock className="h-4 w-4" />
            Operations
          </TabsTrigger>
          <TabsTrigger value="facilities" className="flex items-center gap-2">
            <Settings2 className="h-4 w-4" />
            Facilities
          </TabsTrigger>
        </TabsList>

        {/* Branding Tab */}
        <TabsContent value="branding">
          <Card>
            <CardHeader>
              <CardTitle>Hospital Branding</CardTitle>
              <CardDescription>
                Configure your hospital&apos;s name, logo, and legal information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tenantName">Hospital Name *</Label>
                  <Input
                    id="tenantName"
                    {...form.register("tenantName")}
                    placeholder="Enter hospital name"
                  />
                  {form.formState.errors.tenantName && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.tenantName.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="legalName">Legal Name</Label>
                  <Input
                    id="legalName"
                    {...form.register("legalName")}
                    placeholder="Legal business name"
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="hospitalType">Hospital Type</Label>
                  <Select
                    value={form.watch("hospitalType") || ""}
                    onValueChange={(value) =>
                      form.setValue(
                        "hospitalType",
                        value as UpdateHospitalConfigRequest["hospitalType"],
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="general">General Hospital</SelectItem>
                      <SelectItem value="specialty">
                        Specialty Hospital
                      </SelectItem>
                      <SelectItem value="multi-specialty">
                        Multi-Specialty Hospital
                      </SelectItem>
                      <SelectItem value="teaching">
                        Teaching Hospital
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="bedCapacity">Bed Capacity</Label>
                  <Input
                    id="bedCapacity"
                    type="number"
                    {...form.register("bedCapacity", { valueAsNumber: true })}
                    placeholder="Total beds"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="logoUrl">Logo URL</Label>
                <Input
                  id="logoUrl"
                  {...form.register("logoUrl")}
                  placeholder="Enter logo URL or upload"
                />
                <p className="text-sm text-muted-foreground">
                  Recommended size: 200x200px, PNG or SVG format
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Contact Tab */}
        <TabsContent value="contact">
          <Card>
            <CardHeader>
              <CardTitle>Contact Information</CardTitle>
              <CardDescription>
                Hospital address, phone, email, and GST details
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="addressLine1">Address Line 1</Label>
                <Input
                  id="addressLine1"
                  {...form.register("addressLine1")}
                  placeholder="Street address"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="addressLine2">Address Line 2</Label>
                <Input
                  id="addressLine2"
                  {...form.register("addressLine2")}
                  placeholder="Building, floor, etc."
                />
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    {...form.register("city")}
                    placeholder="City"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    {...form.register("state")}
                    placeholder="State"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="postalCode">Pincode</Label>
                  <Input
                    id="postalCode"
                    {...form.register("postalCode")}
                    placeholder="6-digit pincode"
                    maxLength={6}
                  />
                  {form.formState.errors.postalCode && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.postalCode.message}
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    {...form.register("phone")}
                    placeholder="10-digit mobile number"
                    maxLength={10}
                  />
                  {form.formState.errors.phone && (
                    <p className="text-sm text-destructive">
                      {form.formState.errors.phone.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    {...form.register("email")}
                    placeholder="contact@hospital.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="gstin">GSTIN</Label>
                <Input
                  id="gstin"
                  {...form.register("gstin")}
                  placeholder="15-character GSTIN"
                  maxLength={15}
                  className="uppercase"
                />
                {form.formState.errors.gstin && (
                  <p className="text-sm text-destructive">
                    {form.formState.errors.gstin.message}
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  Format: 22AAAAA0000A1Z5
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Operations Tab */}
        <TabsContent value="operations">
          <Card>
            <CardHeader>
              <CardTitle>Operating Hours & Settings</CardTitle>
              <CardDescription>
                Configure working hours, timezone, and appointment settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="workingHoursStart">Opening Time</Label>
                  <Input
                    id="workingHoursStart"
                    type="time"
                    {...form.register("workingHoursStart")}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="workingHoursEnd">Closing Time</Label>
                  <Input
                    id="workingHoursEnd"
                    type="time"
                    {...form.register("workingHoursEnd")}
                  />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="appointmentDuration">
                    Default Appointment Duration (minutes)
                  </Label>
                  <Input
                    id="appointmentDuration"
                    type="number"
                    {...form.register("appointmentDuration", {
                      valueAsNumber: true,
                    })}
                    min={5}
                    max={120}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={form.watch("timezone") || "Asia/Kolkata"}
                    onValueChange={(value) =>
                      form.setValue("timezone", value as "Asia/Kolkata" | "UTC")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Asia/Kolkata">
                        Asia/Kolkata (IST)
                      </SelectItem>
                      <SelectItem value="UTC">UTC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="currency">Currency</Label>
                  <Select
                    value={form.watch("currency") || "INR"}
                    onValueChange={(value) =>
                      form.setValue("currency", value as "INR" | "USD")
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="INR">INR (₹)</SelectItem>
                      <SelectItem value="USD">USD ($)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="dateFormat">Date Format</Label>
                  <Select
                    value={form.watch("dateFormat") || "DD/MM/YYYY"}
                    onValueChange={(value) =>
                      form.setValue(
                        "dateFormat",
                        value as "DD/MM/YYYY" | "MM/DD/YYYY" | "YYYY-MM-DD",
                      )
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="DD/MM/YYYY">DD/MM/YYYY</SelectItem>
                      <SelectItem value="MM/DD/YYYY">MM/DD/YYYY</SelectItem>
                      <SelectItem value="YYYY-MM-DD">YYYY-MM-DD</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="primaryLanguage">Primary Language</Label>
                  <Input
                    id="primaryLanguage"
                    {...form.register("primaryLanguage")}
                    placeholder="en"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Facilities Tab */}
        <TabsContent value="facilities">
          <Card>
            <CardHeader>
              <CardTitle>Hospital Facilities</CardTitle>
              <CardDescription>
                Configure available facilities and capabilities
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <FacilitySwitch
                  id="hasEmergency"
                  label="Emergency Department"
                  description="24/7 emergency services"
                  checked={form.watch("hasEmergency") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasEmergency", checked)
                  }
                />

                <FacilitySwitch
                  id="hasICU"
                  label="Intensive Care Unit (ICU)"
                  description="Adult intensive care"
                  checked={form.watch("hasICU") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasICU", checked)
                  }
                />

                <FacilitySwitch
                  id="hasNICU"
                  label="Neonatal ICU (NICU)"
                  description="Newborn intensive care"
                  checked={form.watch("hasNICU") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasNICU", checked)
                  }
                />

                <FacilitySwitch
                  id="hasPICU"
                  label="Pediatric ICU (PICU)"
                  description="Pediatric intensive care"
                  checked={form.watch("hasPICU") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasPICU", checked)
                  }
                />

                <FacilitySwitch
                  id="hasOperationTheater"
                  label="Operation Theater"
                  description="Surgical facilities"
                  checked={form.watch("hasOperationTheater") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasOperationTheater", checked)
                  }
                />

                <FacilitySwitch
                  id="hasLaboratory"
                  label="Laboratory"
                  description="In-house lab services"
                  checked={form.watch("hasLaboratory") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasLaboratory", checked)
                  }
                />

                <FacilitySwitch
                  id="hasPharmacy"
                  label="Pharmacy"
                  description="In-house pharmacy"
                  checked={form.watch("hasPharmacy") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasPharmacy", checked)
                  }
                />

                <FacilitySwitch
                  id="hasRadiology"
                  label="Radiology"
                  description="X-ray, CT, MRI services"
                  checked={form.watch("hasRadiology") ?? false}
                  onCheckedChange={(checked) =>
                    form.setValue("hasRadiology", checked)
                  }
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Configuration
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

// =============================================================================
// HELPER COMPONENTS
// =============================================================================

function FacilitySwitch({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-4">
      <div className="space-y-0.5">
        <Label htmlFor={id} className="text-base">
          {label}
        </Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}
