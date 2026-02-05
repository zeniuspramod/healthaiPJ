"use client";

/**
 * Rate List Item Form Component
 * Location: apps/hospital/components/rate-list/rate-list-item-form.tsx
 * Requirements: 9.4-9.11, 11.1-11.10
 *
 * Multi-tier pricing form for India hospitals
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
  Textarea,
  Separator,
} from "@healthai/ui";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import {
  createRateListItem,
  updateRateListItem,
} from "@/lib/hooks/use-rate-list";
import { useServiceCategories } from "@/lib/hooks/use-service-category";
import {
  createRateListItemRequestSchema,
  type CreateRateListItemRequest,
  type RateListItemResponse,
} from "@/services/rate-list";

interface RateListItemFormProps {
  rateListId: string;
  item?: RateListItemResponse | null;
  onClose: () => void;
}

const GST_RATES = ["0", "5", "12", "18", "28"];
const UNITS = [
  { value: "per_service", label: "Per Service" },
  { value: "per_day", label: "Per Day" },
  { value: "per_hour", label: "Per Hour" },
  { value: "per_unit", label: "Per Unit" },
];

export function RateListItemForm({
  rateListId,
  item,
  onClose,
}: RateListItemFormProps) {
  const [isSaving, setIsSaving] = useState(false);
  const { data: categoriesData } = useServiceCategories({ pageSize: 100 });

  const form = useForm<Omit<CreateRateListItemRequest, "rateListId">>({
    resolver: zodResolver(
      createRateListItemRequestSchema.omit({ rateListId: true }),
    ),
    defaultValues: item
      ? {
          serviceName: item.serviceName,
          serviceCode: item.serviceCode,
          categoryId: item.categoryId,
          description: item.description,
          basePrice: item.basePrice,
          generalPrice: item.generalPrice,
          semiPrivatePrice: item.semiPrivatePrice,
          privatePrice: item.privatePrice,
          deluxePrice: item.deluxePrice,
          superDeluxePrice: item.superDeluxePrice,
          icuPrice: item.icuPrice,
          unit: item.unit as CreateRateListItemRequest["unit"],
          quantity: item.quantity,
          isTaxable: item.isTaxable,
          gstRate: item.gstRate,
          hsnCode: item.hsnCode,
        }
      : {
          serviceName: "",
          serviceCode: "",
          categoryId: null,
          description: "",
          basePrice: 0,
          generalPrice: null,
          semiPrivatePrice: null,
          privatePrice: null,
          deluxePrice: null,
          superDeluxePrice: null,
          icuPrice: null,
          unit: "per_service",
          quantity: 1,
          isTaxable: true,
          gstRate: 18,
          hsnCode: "",
        },
  });

  const onSubmit = async (
    data: Omit<CreateRateListItemRequest, "rateListId">,
  ) => {
    setIsSaving(true);
    try {
      if (item) {
        await updateRateListItem(item.id, data);
      } else {
        await createRateListItem(rateListId, data);
      }
      onClose();
    } catch (error) {
      console.error("Failed to save:", error);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <CardTitle>{item ? "Edit Service" : "Add Service"}</CardTitle>
            <CardDescription>
              {item
                ? "Update service pricing"
                : "Add a new service to the rate list"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info */}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="serviceName">Service Name *</Label>
              <Input
                id="serviceName"
                {...form.register("serviceName")}
                placeholder="e.g., General Consultation"
              />
              {form.formState.errors.serviceName && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.serviceName.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="serviceCode">Service Code *</Label>
              <Input
                id="serviceCode"
                {...form.register("serviceCode")}
                placeholder="e.g., CONS-GEN"
                className="uppercase"
              />
              {form.formState.errors.serviceCode && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.serviceCode.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="categoryId">Category</Label>
              <Select
                value={form.watch("categoryId") || "none"}
                onValueChange={(value) =>
                  form.setValue("categoryId", value === "none" ? null : value)
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Category</SelectItem>
                  {categoriesData?.data?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name} ({cat.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="unit">Unit</Label>
              <Select
                value={form.watch("unit")}
                onValueChange={(value) =>
                  form.setValue(
                    "unit",
                    value as CreateRateListItemRequest["unit"],
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((unit) => (
                    <SelectItem key={unit.value} value={unit.value}>
                      {unit.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...form.register("description")}
              placeholder="Service description..."
              rows={2}
            />
          </div>

          <Separator />

          {/* Pricing */}
          <div>
            <h3 className="mb-4 text-lg font-medium">Pricing (₹)</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="basePrice">Base Price *</Label>
                <Input
                  id="basePrice"
                  type="number"
                  {...form.register("basePrice", { valueAsNumber: true })}
                  min={0}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quantity">Default Quantity</Label>
                <Input
                  id="quantity"
                  type="number"
                  {...form.register("quantity", { valueAsNumber: true })}
                  min={1}
                />
              </div>
            </div>
          </div>

          {/* Multi-tier Pricing */}
          <div>
            <h4 className="mb-4 text-sm font-medium text-muted-foreground">
              Room Category Pricing (Optional)
            </h4>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="generalPrice">General Ward</Label>
                <Input
                  id="generalPrice"
                  type="number"
                  {...form.register("generalPrice", { valueAsNumber: true })}
                  placeholder="Same as base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="semiPrivatePrice">Semi-Private</Label>
                <Input
                  id="semiPrivatePrice"
                  type="number"
                  {...form.register("semiPrivatePrice", {
                    valueAsNumber: true,
                  })}
                  placeholder="Same as base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="privatePrice">Private</Label>
                <Input
                  id="privatePrice"
                  type="number"
                  {...form.register("privatePrice", { valueAsNumber: true })}
                  placeholder="Same as base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deluxePrice">Deluxe</Label>
                <Input
                  id="deluxePrice"
                  type="number"
                  {...form.register("deluxePrice", { valueAsNumber: true })}
                  placeholder="Same as base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="superDeluxePrice">Super Deluxe</Label>
                <Input
                  id="superDeluxePrice"
                  type="number"
                  {...form.register("superDeluxePrice", {
                    valueAsNumber: true,
                  })}
                  placeholder="Same as base"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="icuPrice">ICU</Label>
                <Input
                  id="icuPrice"
                  type="number"
                  {...form.register("icuPrice", { valueAsNumber: true })}
                  placeholder="Same as base"
                />
              </div>
            </div>
          </div>

          <Separator />

          {/* Tax Info */}
          <div>
            <h3 className="mb-4 text-lg font-medium">Tax Information</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="hsnCode">HSN Code</Label>
                <Input
                  id="hsnCode"
                  {...form.register("hsnCode")}
                  placeholder="4-8 digits"
                  maxLength={8}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstRate">GST Rate (%)</Label>
                <Select
                  value={String(form.watch("gstRate"))}
                  onValueChange={(value) =>
                    form.setValue("gstRate", Number(value))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {GST_RATES.map((rate) => (
                      <SelectItem key={rate} value={rate}>
                        {rate}%
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-lg border p-4">
              <div className="space-y-0.5">
                <Label htmlFor="isTaxable" className="text-base">
                  Taxable
                </Label>
                <p className="text-sm text-muted-foreground">
                  Apply GST to this service
                </p>
              </div>
              <Switch
                id="isTaxable"
                checked={form.watch("isTaxable")}
                onCheckedChange={(checked) =>
                  form.setValue("isTaxable", checked)
                }
              />
            </div>
          </div>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="mr-2 h-4 w-4" />
                  {item ? "Update" : "Add"} Service
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
