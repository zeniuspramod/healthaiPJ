"use client";

import { useEffect, useState } from "react";
import { StepProps } from "../tenant-onboarding-wizard";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Badge,
  Button,
  Alert,
  AlertDescription,
} from "@healthai/ui"
import { Loader2, AlertCircle, RefreshCw } from "lucide-react"

interface LicenseType {
  id: string;
  key: string;
  name: string;
  description: string;
  category: string;
  quantity: number;
}

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  planType: string;
  price: number;
  currency: string;
  billingCycle: string;
  licenseTypes: LicenseType[];
}

export function LicensesStep({ data, onChange }: StepProps) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    (data as any).subscriptionPlanId || ''
  );

  useEffect(() => {
    if (data.organizationTypeId) {
      fetchSubscriptionPlans();
    } else {
      // If no org type selected yet (shouldn't happen if flow is followed), load all available?
      // Or maybe wait? valid flow implies orgType is selected.
      fetchSubscriptionPlans();
    }
  }, [data.organizationTypeId]);

  const fetchSubscriptionPlans = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const queryParams = new URLSearchParams();
      // Don't filter by 'available' - show all plans for tenant creation
      if (data.organizationTypeId) {
        queryParams.set('organizationTypeId', data.organizationTypeId);
      }

      const response = await fetch(`/api/subscription-plans?${queryParams.toString()}`);

      if (!response.ok) {
        throw new Error('Failed to fetch subscription plans');
      }

      const result = await response.json();
      setPlans(result.plans || []);
    } catch (err) {
      console.error('Error fetching subscription plans:', err);
      setError(err instanceof Error ? err.message : 'Failed to load subscription plans');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlanSelect = (value: string) => {
    setSelectedPlanId(value);

    // Update form data with subscriptionPlanId
    // Use empty string for "none" selection
    onChange({
      subscriptionPlanId: value === 'none' ? undefined : value
    } as any);
  };

  const handleRetry = () => {
    fetchSubscriptionPlans();
  };

  const selectedPlan = plans.find(p => p.id === selectedPlanId);

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Subscription Plan (Optional)</h3>
        <p className="text-sm text-muted-foreground">
          Select a subscription plan for this tenant. The plan includes a set of licenses that will be automatically assigned. You can skip this step and configure later.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          <span className="ml-2 text-sm text-muted-foreground">Loading subscription plans...</span>
        </div>
      ) : error ? (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between">
            <span>{error}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRetry}
              className="ml-4"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      ) : plans.length === 0 ? (
        <div className="text-center py-8 border-2 border-dashed rounded-lg">
          <p className="text-muted-foreground">No subscription plans available.</p>
          <p className="text-sm text-muted-foreground mt-2">
            Create subscription plans in the Subscriptions page to assign them to tenants.
          </p>
        </div>
      ) : (
        <>
          {/* Subscription Plan Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Select Subscription Plan</CardTitle>
              <CardDescription>
                Choose a plan that includes the licenses this tenant needs
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Select
                value={selectedPlanId}
                onValueChange={handlePlanSelect}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a subscription plan (optional)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No Subscription</SelectItem>
                  {plans.map((plan) => (
                    <SelectItem key={plan.id} value={plan.id}>
                      {plan.name} - ${plan.price}/{plan.billingCycle} ({plan.planType})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardContent>
          </Card>

          {/* Display Included Licenses */}
          {selectedPlan && (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Included Licenses</CardTitle>
                <CardDescription>
                  The following licenses will be automatically assigned to this tenant
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedPlan.licenseTypes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    This plan does not include any licenses.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {selectedPlan.licenseTypes.map((license) => (
                      <div key={license.id} className="flex items-start gap-3 p-3 border rounded-lg bg-muted/50">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary">{license.name}</Badge>
                            <span className="text-xs text-muted-foreground">
                              Quantity: {license.quantity}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">{license.description}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Category: {license.category}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {selectedPlan && (
            <div className="text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="font-medium text-blue-900">Selected Plan: {selectedPlan.name}</p>
              <p className="text-blue-700">
                {selectedPlan.licenseTypes.length} {selectedPlan.licenseTypes.length === 1 ? 'license' : 'licenses'} will be assigned
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
