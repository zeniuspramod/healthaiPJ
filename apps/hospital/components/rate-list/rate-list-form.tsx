"use client";

/**
 * Rate List Form Component
 * Location: apps/hospital/components/rate-list/rate-list-form.tsx
 * Requirements: 9.4-9.11, 11.1-11.10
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
  Checkbox,
} from "@healthai/ui";
import { Loader2, Save, ArrowLeft } from "lucide-react";
import { createRateList, updateRateList } from "@/lib/hooks/use-rate-list";
import {
  createRateListRequestSchema,
  type CreateRateListRequest,
  type RateListResponse,
} from "@/services/rate-list";

interface RateListFormProps {
  rateList?: RateListResponse | null;
  onClose: () => void;
}

const APPLICABILITY_OPTIONS = [
  { value: "general", label: "General" },
  { value: "insurance", label: "Insurance" },
  { value: "corporate", label: "Corporate" },
  { value: "government", label: "Government" },
  { value: "vip", label: "VIP" },
];

const ROOM_CATEGORIES = [
  { value: "GENERAL", label: "General Ward" },
  { value: "SEMI_PRIVATE", label: "Semi-Private" },
  { value: "PRIVATE", label: "Private" },
  { value: "DELUXE", label: "Deluxe" },
  { value: "SUPER_DELUXE", label: "Super Deluxe" },
  { value: "ICU", label: "ICU" },
];

export function RateListForm({ rateList, onClose }: RateListFormProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [selectedApplicability, setSelectedApplicability] = useState<string[]>(
    rateList?.applicableFor || ["general"],
  );

  const form = useForm({
    resolver: zodResolver(createRateListRequestSchema),
    defaultValues: rateList
      ? {
          name: rateList.name,
          code: rateList.code,
          description: rateList.description,
          applicableFor:
            rateList.applicableFor as CreateRateListRequest["applicableFor"],
          roomCategory:
            rateList.roomCategory as CreateRateListRequest["roomCategory"],
          priority: rateList.priority,
          effectiveFrom: new Date(rateList.effectiveFrom),
          effectiveTo: rateList.effectiveTo
            ? new Date(rateList.effectiveTo)
            : null,
          isDefault: rateList.isDefault,
        }
      : {
          name: "",
          code: "",
          description: "",
          applicableFor: ["general"] as CreateRateListRequest["applicableFor"],
          roomCategory: null,
          priority: 1,
          effectiveFrom: new Date(),
          effectiveTo: null,
          isDefault: false,
        },
  });

  const toggleApplicability = (value: string) => {
    const newValues = selectedApplicability.includes(value)
      ? selectedApplicability.filter((v) => v !== value)
      : [...selectedApplicability, value];

    if (newValues.length > 0) {
      setSelectedApplicability(newValues);
      form.setValue(
        "applicableFor",
        newValues as CreateRateListRequest["applicableFor"],
      );
    }
  };

  const onSubmit = async (data: CreateRateListRequest) => {
    setIsSaving(true);
    try {
      if (rateList) {
        await updateRateList(rateList.id, data);
      } else {
        await createRateList(data);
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
            <CardTitle>
              {rateList ? "Edit Rate List" : "New Rate List"}
            </CardTitle>
            <CardDescription>
              {rateList
                ? "Update rate list details"
                : "Create a new pricing rate list"}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Rate List Name *</Label>
              <Input
                id="name"
                {...form.register("name")}
                placeholder="e.g., Standard Rate List 2026"
              />
              {form.formState.errors.name && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="code">Rate List Code *</Label>
              <Input
                id="code"
                {...form.register("code")}
                placeholder="e.g., STD-2026"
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
              placeholder="Rate list description..."
              rows={2}
            />
          </div>

          <div className="space-y-2">
            <Label>Applicable For *</Label>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {APPLICABILITY_OPTIONS.map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={`app-${option.value}`}
                    checked={selectedApplicability.includes(option.value)}
                    onCheckedChange={() => toggleApplicability(option.value)}
                  />
                  <Label
                    htmlFor={`app-${option.value}`}
                    className="text-sm font-normal"
                  >
                    {option.label}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="roomCategory">Room Category</Label>
              <Select
                value={form.watch("roomCategory") || "none"}
                onValueChange={(value) =>
                  form.setValue(
                    "roomCategory",
                    value === "none"
                      ? null
                      : (value as CreateRateListRequest["roomCategory"]),
                  )
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select room category" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">All Categories</SelectItem>
                  {ROOM_CATEGORIES.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="priority">Priority</Label>
              <Input
                id="priority"
                type="number"
                {...form.register("priority", { valueAsNumber: true })}
                min={1}
                max={100}
              />
              <p className="text-xs text-muted-foreground">
                Higher priority rate lists are applied first
              </p>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="effectiveFrom">Effective From *</Label>
              <Input
                id="effectiveFrom"
                type="date"
                {...form.register("effectiveFrom", { valueAsDate: true })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="effectiveTo">Effective To</Label>
              <Input
                id="effectiveTo"
                type="date"
                {...form.register("effectiveTo", { valueAsDate: true })}
              />
              <p className="text-xs text-muted-foreground">
                Leave empty for no end date
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="isDefault" className="text-base">
                Default Rate List
              </Label>
              <p className="text-sm text-muted-foreground">
                Use this rate list when no other rate list matches
              </p>
            </div>
            <Switch
              id="isDefault"
              checked={form.watch("isDefault")}
              onCheckedChange={(checked) => form.setValue("isDefault", checked)}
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
                  {rateList ? "Update" : "Create"} Rate List
                </>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
