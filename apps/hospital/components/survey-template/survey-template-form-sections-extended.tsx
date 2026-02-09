/**
 * Survey Template Form Sections (Part 2)
 * Location: apps/hospital/components/survey-template/survey-template-form-sections-extended.tsx
 * Requirements: 6.4-6.8, 7.1, 7.2
 *
 * Contains: SchedulingSection, TriggerDeliverySection, IncentivesSection, CompletionSection
 * Core sections in survey-template-form-sections.tsx
 */

"use client";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
  Switch,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Checkbox,
  Label,
} from "@healthai/ui";
import type {
  TriggerEvent,
  DeliveryChannel,
  IncentiveType,
} from "@/services/survey-template";
import {
  TRIGGER_EVENT_LABELS,
  DELIVERY_CHANNEL_LABELS,
} from "@/services/survey-template";
import { type SectionProps, FieldError } from "./survey-template-form-sections";

// ─── Constants ───────────────────────────────────────────────────────────────

const INCENTIVE_TYPE_LABELS: Record<IncentiveType, string> = {
  discount: "Discount",
  cashback: "Cashback",
  points: "Points",
  gift: "Gift",
};

// ─── Scheduling Section ──────────────────────────────────────────────────────

export function SchedulingSection({ form }: SectionProps): React.ReactElement {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Scheduling</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="startDate">Start Date</Label>
            <Input
              id="startDate"
              type="datetime-local"
              {...register("startDate")}
            />
            <p className="text-xs text-muted-foreground">
              Leave empty for immediate availability
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="endDate">End Date</Label>
            <Input
              id="endDate"
              type="datetime-local"
              {...register("endDate")}
            />
            <FieldError message={errors.endDate?.message as string} />
            <p className="text-xs text-muted-foreground">
              Leave empty for no expiration
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Trigger & Delivery Section ──────────────────────────────────────────────

export function TriggerDeliverySection({
  form,
}: SectionProps): React.ReactElement {
  const {
    setValue,
    watch,
    register,
    formState: { errors },
  } = form;
  const autoTrigger = watch("autoTrigger");
  const triggerEvent = watch("triggerEvent");
  const deliveryChannels = watch("deliveryChannels") ?? [];

  const toggleChannel = (channel: DeliveryChannel): void => {
    const updated = deliveryChannels.includes(channel)
      ? deliveryChannels.filter((c: DeliveryChannel) => c !== channel)
      : [...deliveryChannels, channel];
    setValue("deliveryChannels", updated, { shouldValidate: true });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Trigger &amp; Delivery</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="autoTrigger">Auto Trigger</Label>
            <p className="text-xs text-muted-foreground">
              Automatically send survey after a hospital event
            </p>
          </div>
          <Switch
            id="autoTrigger"
            checked={autoTrigger}
            onCheckedChange={(v) => setValue("autoTrigger", v)}
          />
        </div>

        {autoTrigger && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Trigger Event *</Label>
              <Select
                value={triggerEvent ?? ""}
                onValueChange={(v) =>
                  setValue("triggerEvent", v as TriggerEvent, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select event" />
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
              <FieldError message={errors.triggerEvent?.message as string} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="triggerDelayHours">Delay (hours)</Label>
              <Input
                id="triggerDelayHours"
                type="number"
                min={0}
                {...register("triggerDelayHours", { valueAsNumber: true })}
                placeholder="0"
              />
              <p className="text-xs text-muted-foreground">
                Hours to wait after trigger event before sending
              </p>
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label>Delivery Channels</Label>
          <div className="flex flex-wrap gap-4">
            {Object.entries(DELIVERY_CHANNEL_LABELS).map(([value, label]) => (
              <div key={value} className="flex items-center gap-2">
                <Checkbox
                  id={`channel-${value}`}
                  checked={deliveryChannels.includes(value as DeliveryChannel)}
                  onCheckedChange={() =>
                    toggleChannel(value as DeliveryChannel)
                  }
                />
                <Label htmlFor={`channel-${value}`} className="font-normal">
                  {label}
                </Label>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// ─── Incentives Section ──────────────────────────────────────────────────────

export function IncentivesSection({ form }: SectionProps): React.ReactElement {
  const {
    setValue,
    watch,
    register,
    formState: { errors },
  } = form;
  const hasIncentive = watch("hasIncentive");
  const incentiveType = watch("incentiveType");

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Incentives</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="hasIncentive">Enable Incentive</Label>
            <p className="text-xs text-muted-foreground">
              Offer a reward for completing the survey
            </p>
          </div>
          <Switch
            id="hasIncentive"
            checked={hasIncentive}
            onCheckedChange={(v) => setValue("hasIncentive", v)}
          />
        </div>

        {hasIncentive && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Incentive Type *</Label>
                <Select
                  value={incentiveType ?? ""}
                  onValueChange={(v) =>
                    setValue("incentiveType", v as IncentiveType, {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(INCENTIVE_TYPE_LABELS).map(
                      ([value, label]) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
                <FieldError message={errors.incentiveType?.message as string} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="incentiveValue">Incentive Value *</Label>
                <Input
                  id="incentiveValue"
                  type="number"
                  min={0}
                  {...register("incentiveValue", { valueAsNumber: true })}
                  placeholder="e.g. 100"
                />
                <FieldError
                  message={errors.incentiveValue?.message as string}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="incentiveDescription">
                Incentive Description
              </Label>
              <Input
                id="incentiveDescription"
                {...register("incentiveDescription")}
                placeholder="e.g. ₹100 discount on next visit"
              />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

// ─── Completion Section ──────────────────────────────────────────────────────

export function CompletionSection({ form }: SectionProps): React.ReactElement {
  const {
    register,
    formState: { errors },
  } = form;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Completion</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="estimatedMinutes">Estimated Minutes</Label>
          <Input
            id="estimatedMinutes"
            type="number"
            min={1}
            {...register("estimatedMinutes", { valueAsNumber: true })}
            placeholder="e.g. 5"
          />
          <p className="text-xs text-muted-foreground">
            Approximate time to complete the survey
          </p>
        </div>
        <div className="space-y-2">
          <Label htmlFor="completionMessage">Completion Message</Label>
          <Textarea
            id="completionMessage"
            {...register("completionMessage")}
            placeholder="Thank you for your feedback!"
            rows={3}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="redirectUrl">Redirect URL</Label>
          <Input
            id="redirectUrl"
            {...register("redirectUrl")}
            placeholder="Enter the URL here"
          />
          <FieldError message={errors.redirectUrl?.message as string} />
          <p className="text-xs text-muted-foreground">
            URL to redirect after survey completion
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
