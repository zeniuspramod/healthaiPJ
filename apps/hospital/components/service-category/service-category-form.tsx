"use client";

/**
 * Service Category Form Component
 * Location: apps/hospital/components/service-category/service-category-form.tsx
 * Requirements: 9.1-9.3, 11.1-11.10
 */

import { useState } from "react";
import { useForm } from "react-hook-form";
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
} from "@healthai/ui";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import {
  useServiceCategories,
  createServiceCategory,
  updateServiceCategory,
} from "@/lib/hooks/use-service-category";
import type { ServiceCategoryResponse } from "@/services/service-category";

interface ServiceCategoryFormProps {
  category?: ServiceCategoryResponse | null;
  onClose: () => void;
}

const GST_RATES = ["0", "5", "12", "18", "28"];

// Form values type with required fields
interface FormValues {
  name: string;
  code: string;
  description?: string | null;
  parentCategoryId?: string | null;
  hsnCode?: string | null;
  gstRate: number;
  isTaxable: boolean;
  taxCategory?: "goods" | "services" | null;
}

export function ServiceCategoryForm({
  category,
  onClose,
}: ServiceCategoryFormProps) {
  const [isSaving, setIsSaving] = useState(false);
  const { data: categoriesData } = useServiceCategories({ pageSize: 100 });

  const form = useForm<FormValues>({
    defaultValues: category
      ? {
          name: category.name,
          code: category.code,
          description: category.description,
          parentCategoryId: category.parentCategoryId,
          hsnCode: category.hsnCode,
          gstRate: category.gstRate,
          isTaxable: category.isTaxable,
          taxCategory: category.taxCategory as "goods" | "services" | null,
        }
      : {
          name: "",
          code: "",
          description: "",
          parentCategoryId: null,
          hsnCode: "",
          gstRate: 18,
          isTaxable: true,
          taxCategory: "services",
        },
  });

  const onSubmit = async (data: FormValues) => {
    setIsSaving(true);
    try {
      if (category) {
        await updateServiceCategory(category.id, data);
      } else {
        await createServiceCategory(data);
      }
      onClose();
    } catch (error) {
      console.error("Failed to save:", error);
    } finally {
      setIsSaving(false);
    }
  };

  // Filter out current category from parent options
  const parentOptions = categoriesData?.data?.filter(
    (c) => c.id !== category?.id && c.level < 3,
  );

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onClose}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <CardTitle>{category ? "Edit Category" : "New Category"}</CardTitle>
            <CardDescription>
              {category
                ? "Update service category details"
                : "Create a new service category"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Category Name *</Label>
              <Input
                id="name"
                {...form.register("name")}
                placeholder="e.g., Consultation Services"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">Category Code *</Label>
              <Input
                id="code"
                {...form.register("code")}
                placeholder="e.g., CONSULT"
                className="uppercase"
              />
              {form.formState.errors.code && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.code.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              {...form.register("description")}
              placeholder="Category description..."
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="parentCategoryId">Parent Category</Label>
            <Select
              value={form.watch("parentCategoryId") || "none"}
              onValueChange={(value) =>
                form.setValue(
                  "parentCategoryId",
                  value === "none" ? null : value,
                )
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select parent category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No Parent (Root Category)</SelectItem>
                {parentOptions?.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name} ({c.code})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="hsnCode">HSN Code</Label>
              <Input
                id="hsnCode"
                {...form.register("hsnCode")}
                placeholder="4-8 digits"
                maxLength={8}
              />
              {form.formState.errors.hsnCode && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.hsnCode.message}
                </p>
              )}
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

            <div className="space-y-2">
              <Label htmlFor="taxCategory">Tax Category</Label>
              <Select
                value={form.watch("taxCategory") || "services"}
                onValueChange={(value) =>
                  form.setValue("taxCategory", value as "goods" | "services")
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="services">Services</SelectItem>
                  <SelectItem value="goods">Goods</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="isTaxable" className="text-base">
                Taxable
              </Label>
              <p className="text-sm text-muted-foreground">
                Apply GST to services in this category
              </p>
            </div>
            <Switch
              id="isTaxable"
              checked={form.watch("isTaxable")}
              onCheckedChange={(checked) => form.setValue("isTaxable", checked)}
            />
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
                  {category ? "Update" : "Create"} Category
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
