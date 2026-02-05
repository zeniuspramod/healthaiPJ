/**
 * Consent Template Form Component
 * Location: apps/hospital/components/consent-template/consent-template-form.tsx
 * Requirements: 10.1-10.11
 */

"use client";

import { useEffect } from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Textarea,
  Switch,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
} from "@healthai/ui";
import { Save, X } from "lucide-react";
import {
  createConsentTemplateRequestSchema,
  type CreateConsentTemplateRequest,
  type ConsentTemplateResponse,
  CONSENT_TYPE_LABELS,
  TRIGGER_EVENT_LABELS,
  SIGNATORY_TYPE_LABELS,
  SIGNATURE_METHOD_LABELS,
  DATA_SCOPE_LABELS,
  type ConsentType,
  type TriggerEvent,
  type SignatoryType,
  type SignatureMethod,
  type DataScope,
} from "@/services/consent-template";
import {
  createConsentTemplate,
  updateConsentTemplate,
} from "@/lib/hooks/use-consent-template";

interface ConsentTemplateFormProps {
  template?: ConsentTemplateResponse | null;
  onSuccess?: () => void;
  onCancel?: () => void;
}

export function ConsentTemplateForm({
  template,
  onSuccess,
  onCancel,
}: ConsentTemplateFormProps) {
  const isEdit = !!template;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateConsentTemplateRequest>({
    resolver: zodResolver(createConsentTemplateRequestSchema) as never,
    defaultValues: {
      code: "",
      name: "",
      version: "1.0",
      consentType: "TREATMENT",
      triggerEvent: "registration",
      isRequired: false,
      departments: ["all"],
      isRenewable: true,
      allowedSignatories: ["patient"],
      witnessRequired: false,
      signatureMethods: ["digital"],
      dataScope: ["medical_records"],
      content: {
        en: { title: "", body: "" },
      },
    },
  });

  // Watch values for controlled components
  const consentType = watch("consentType");
  const triggerEvent = watch("triggerEvent");
  const isRequired = watch("isRequired");
  const isRenewable = watch("isRenewable");
  const witnessRequired = watch("witnessRequired");
  const allowedSignatories = watch("allowedSignatories");
  const signatureMethods = watch("signatureMethods");
  const dataScope = watch("dataScope");

  // Load template data for edit
  useEffect(() => {
    if (template) {
      reset({
        code: template.code,
        name: template.name,
        version: template.version,
        consentType: template.consentType as ConsentType,
        category: template.category || undefined,
        triggerEvent: template.triggerEvent as TriggerEvent,
        isRequired: template.isRequired,
        departments: template.departments,
        defaultDurationDays: template.defaultDurationDays || undefined,
        isRenewable: template.isRenewable,
        allowedSignatories: template.allowedSignatories as SignatoryType[],
        witnessRequired: template.witnessRequired,
        signatureMethods: template.signatureMethods as SignatureMethod[],
        dataScope: template.dataScope as DataScope[],
        content: template.content,
      });
    }
  }, [template, reset]);

  const onSubmit: SubmitHandler<CreateConsentTemplateRequest> = async (
    data,
  ) => {
    try {
      if (isEdit && template) {
        await updateConsentTemplate(template.id, data);
      } else {
        await createConsentTemplate(data);
      }
      onSuccess?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to save");
    }
  };

  const toggleArrayValue = <T extends string>(
    field: "allowedSignatories" | "signatureMethods" | "dataScope",
    value: T,
    currentValues: T[],
  ) => {
    const newValues = currentValues.includes(value)
      ? currentValues.filter((v) => v !== value)
      : [...currentValues, value];
    setValue(field, newValues as never, { shouldValidate: true });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {isEdit ? "Edit Consent Template" : "Create Consent Template"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="code">Template Code *</Label>
              <Input
                id="code"
                {...register("code")}
                placeholder="CONSENT_TREATMENT_GENERAL"
                disabled={isEdit}
              />
              {errors.code && (
                <p className="text-sm text-destructive">
                  {errors.code.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="version">Version *</Label>
              <Input id="version" {...register("version")} placeholder="1.0" />
              {errors.version && (
                <p className="text-sm text-destructive">
                  {errors.version.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Template Name *</Label>
            <Input
              id="name"
              {...register("name")}
              placeholder="General Treatment Consent"
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name.message}</p>
            )}
          </div>

          {/* Classification */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Consent Type *</Label>
              <Select
                value={consentType}
                onValueChange={(v) => setValue("consentType", v as ConsentType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(CONSENT_TYPE_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Trigger Event *</Label>
              <Select
                value={triggerEvent}
                onValueChange={(v) =>
                  setValue("triggerEvent", v as TriggerEvent)
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TRIGGER_EVENT_LABELS).map(
                    ([value, label]) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ),
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              {...register("category")}
              placeholder="general, surgical, diagnostic"
            />
          </div>

          {/* Flags */}
          <div className="flex flex-wrap gap-6">
            <div className="flex items-center gap-2">
              <Switch
                id="isRequired"
                checked={isRequired}
                onCheckedChange={(v) => setValue("isRequired", v)}
              />
              <Label htmlFor="isRequired">Required Consent</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="isRenewable"
                checked={isRenewable}
                onCheckedChange={(v) => setValue("isRenewable", v)}
              />
              <Label htmlFor="isRenewable">Renewable</Label>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="witnessRequired"
                checked={witnessRequired}
                onCheckedChange={(v) => setValue("witnessRequired", v)}
              />
              <Label htmlFor="witnessRequired">Witness Required</Label>
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <Label htmlFor="defaultDurationDays">Default Duration (days)</Label>
            <Input
              id="defaultDurationDays"
              type="number"
              {...register("defaultDurationDays", { valueAsNumber: true })}
              placeholder="Leave empty for indefinite"
            />
            <p className="text-xs text-muted-foreground">
              Leave empty for indefinite validity
            </p>
          </div>

          {/* Allowed Signatories */}
          <div className="space-y-2">
            <Label>Allowed Signatories *</Label>
            <div className="flex flex-wrap gap-4">
              {Object.entries(SIGNATORY_TYPE_LABELS).map(([value, label]) => (
                <div key={value} className="flex items-center gap-2">
                  <Checkbox
                    id={`signatory-${value}`}
                    checked={allowedSignatories?.includes(
                      value as SignatoryType,
                    )}
                    onCheckedChange={() =>
                      toggleArrayValue(
                        "allowedSignatories",
                        value as SignatoryType,
                        allowedSignatories || [],
                      )
                    }
                  />
                  <Label htmlFor={`signatory-${value}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            {errors.allowedSignatories && (
              <p className="text-sm text-destructive">
                {errors.allowedSignatories.message}
              </p>
            )}
          </div>

          {/* Signature Methods */}
          <div className="space-y-2">
            <Label>Signature Methods *</Label>
            <div className="flex flex-wrap gap-4">
              {Object.entries(SIGNATURE_METHOD_LABELS).map(([value, label]) => (
                <div key={value} className="flex items-center gap-2">
                  <Checkbox
                    id={`method-${value}`}
                    checked={signatureMethods?.includes(
                      value as SignatureMethod,
                    )}
                    onCheckedChange={() =>
                      toggleArrayValue(
                        "signatureMethods",
                        value as SignatureMethod,
                        signatureMethods || [],
                      )
                    }
                  />
                  <Label htmlFor={`method-${value}`} className="font-normal">
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            {errors.signatureMethods && (
              <p className="text-sm text-destructive">
                {errors.signatureMethods.message}
              </p>
            )}
          </div>

          {/* Data Scope */}
          <div className="space-y-2">
            <Label>Data Scope *</Label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(DATA_SCOPE_LABELS).map(([value, label]) => (
                <div key={value} className="flex items-center gap-2">
                  <Checkbox
                    id={`scope-${value}`}
                    checked={dataScope?.includes(value as DataScope)}
                    onCheckedChange={() =>
                      toggleArrayValue(
                        "dataScope",
                        value as DataScope,
                        dataScope || [],
                      )
                    }
                  />
                  <Label
                    htmlFor={`scope-${value}`}
                    className="font-normal text-sm"
                  >
                    {label}
                  </Label>
                </div>
              ))}
            </div>
            {errors.dataScope && (
              <p className="text-sm text-destructive">
                {errors.dataScope.message}
              </p>
            )}
          </div>

          {/* Content - English */}
          <div className="space-y-4 border rounded-lg p-4">
            <h3 className="font-medium">Content (English) *</h3>
            <div className="space-y-2">
              <Label htmlFor="content-en-title">Title</Label>
              <Input
                id="content-en-title"
                {...register("content.en.title")}
                placeholder="Consent for Treatment"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="content-en-body">Body</Label>
              <Textarea
                id="content-en-body"
                {...register("content.en.body")}
                placeholder="I hereby consent to..."
                rows={6}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2">
            {onCancel && (
              <Button type="button" variant="outline" onClick={onCancel}>
                <X className="h-4 w-4 mr-1" />
                Cancel
              </Button>
            )}
            <Button type="submit" disabled={isSubmitting}>
              <Save className="h-4 w-4 mr-1" />
              {isSubmitting ? "Saving..." : isEdit ? "Update" : "Create"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
