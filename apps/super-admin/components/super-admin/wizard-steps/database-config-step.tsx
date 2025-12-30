"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { StepProps } from "../tenant-onboarding-wizard";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  RadioGroup,
  RadioGroupItem,
  Label,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@healthai/ui"
import { Database, Shield, CheckCircle, XCircle, Loader2, Globe } from "lucide-react";
import { debounce } from "lodash";

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  planType: string;
  price: number;
  currency: string;
  billingCycle: string;
  licenseTypes: any[];
  pricing: any[];
}

export function DatabaseConfigStep({ data, onChange }: StepProps) {
  const [subdomain, setSubdomain] = useState(data.subdomain || '')
  const [subdomainStatus, setSubdomainStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle')
  const [subdomainErrors, setSubdomainErrors] = useState<string[]>([])
  const [suggestions, setSuggestions] = useState<string[]>([])

  // Subscription Plan State
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [isLoadingPlans, setIsLoadingPlans] = useState(false);
  const [plansError, setPlansError] = useState<string | null>(null);

  // Track if we've already set isolated mode to prevent infinite loops
  const hasSetIsolatedMode = useRef(false)

  // Fetch Subscription Plans
  useEffect(() => {
    const fetchSubscriptionPlans = async () => {
      setIsLoadingPlans(true);
      setPlansError(null);
      try {
        const queryParams = new URLSearchParams();
        // Don't filter by 'available' - show all plans for tenant creation
        // Multiple tenants can use the same plan
        // If we want to filter by org type, we can:
        // if (data.organizationTypeId) queryParams.set('organizationTypeId', data.organizationTypeId);

        const response = await fetch(`/api/subscription-plans?${queryParams.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch subscription plans');

        const result = await response.json();
        setPlans(result.plans || []);
      } catch (err) {
        console.error('Error fetching subscription plans:', err);
        setPlansError(err instanceof Error ? err.message : 'Failed to load plans');
      } finally {
        setIsLoadingPlans(false);
      }
    };

    fetchSubscriptionPlans();
  }, []);

  // Debounced subdomain availability check
  const checkAvailability = useCallback(
    debounce(async (value: string) => {
      if (!value || value.length < 3) {
        setSubdomainStatus('idle')
        setSubdomainErrors([])
        setSuggestions([])
        return
      }

      setSubdomainStatus('checking')

      try {
        const response = await fetch(`/api/subdomains/check?subdomain=${encodeURIComponent(value)}`)
        const result = await response.json()

        if (result.available) {
          setSubdomainStatus('available')
          setSubdomainErrors([])
          setSuggestions([])
        } else {
          setSubdomainStatus(result.errors?.length > 0 ? 'invalid' : 'taken')
          setSubdomainErrors(result.errors || [])
          setSuggestions(result.suggestions || [])
        }
      } catch (error) {
        console.error('Error checking subdomain availability:', error)
        setSubdomainStatus('invalid')
        setSubdomainErrors(['Failed to check availability'])
        setSuggestions([])
      }
    }, 500),
    []
  )

  useEffect(() => {
    checkAvailability(subdomain)
  }, [subdomain, checkAvailability])

  // Automatically configure database provisioning for isolated deployments
  useEffect(() => {
    if (data.deploymentModel === 'isolated' && !hasSetIsolatedMode.current) {
      hasSetIsolatedMode.current = true

      // For isolated deployments, enforce automatic database provisioning
      const updates: any = {
        databaseProvisioningMode: 'new',
        // Clear any existing database connection config since it's not applicable for isolated deployments
        databaseConnectionConfig: undefined
      }

      onChange(updates)
    } else if (data.deploymentModel !== 'isolated') {
      // Reset the flag when switching away from isolated mode
      hasSetIsolatedMode.current = false

      // For shared deployments, we can allow existing database connections
      if (data.databaseProvisioningMode === 'new') {
        onChange({ databaseProvisioningMode: undefined })
      }
    }
  }, [data.deploymentModel, onChange])

  // Validation: Ensure isolated deployments cannot use existing database configuration
  const validateDeploymentModel = useCallback(() => {
    if (data.deploymentModel === 'isolated') {
      // Isolated deployments must use new database provisioning
      if (data.databaseProvisioningMode !== 'new') {
        onChange({ databaseProvisioningMode: 'new' })
      }

      // Clear any existing database connection config
      if (data.databaseConnectionConfig) {
        onChange({ databaseConnectionConfig: undefined })
      }
    }
  }, [data.deploymentModel, data.databaseProvisioningMode, data.databaseConnectionConfig, onChange])

  // Run validation whenever deployment model changes
  useEffect(() => {
    validateDeploymentModel()
  }, [validateDeploymentModel])

  const handleSubdomainChange = (value: string) => {
    // Only allow lowercase letters, numbers, and hyphens
    const sanitized = value.toLowerCase().replace(/[^a-z0-9-]/g, '')
    setSubdomain(sanitized)
    onChange({ subdomain: sanitized })
  }

  const handleSuggestionClick = (suggestion: string) => {
    setSubdomain(suggestion)
    onChange({ subdomain: suggestion })
  }

  // Calculate price for selected country
  const getPlanPrice = (plan: SubscriptionPlan) => {
    // DEBUG: Log what we're working with
    console.log('🔍 getPlanPrice DEBUG:', {
      planName: plan.name,
      selectedCountry: data.country,
      hasPricingArray: !!plan.pricing,
      pricingArrayLength: plan.pricing?.length,
      pricingArray: plan.pricing,
      legacyPrice: plan.price,
      legacyCurrency: plan.currency
    });

    // 1. Regional Price
    const regional = plan.pricing?.find((p: any) => p.countryCode === data.country);
    if (regional) {
      console.log('✅ Found regional pricing:', regional);
      return { price: regional.price, currency: regional.currency };
    }

    // 2. Global Price
    const global = plan.pricing?.find((p: any) => !p.countryCode);
    if (global) {
      console.log('⚠️ Using global pricing (no regional match):', global);
      return { price: global.price, currency: global.currency };
    }

    // 3. Legacy Fallback
    console.log('⚠️ Using legacy fallback pricing');
    return { price: plan.price, currency: plan.currency };
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Platform Configuration</h3>
        <p className="text-sm text-muted-foreground">
          Configure technical provisioning details and subscription.
        </p>
      </div>

      {/* Deployment Model Section */}
      <div className="space-y-2">
        <Label className="text-base font-medium">
          Deployment Model <span className="text-destructive">*</span>
        </Label>
        <RadioGroup
          value={data.deploymentModel || ''}
          onValueChange={(value: string) => onChange({
            deploymentModel: value as 'shared' | 'isolated'
          })}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <Card className={`cursor-pointer transition-all hover:bg-gray-50 ${data.deploymentModel === 'shared' ? 'border-[#FF6B35] ring-1 ring-[#FF6B35] bg-orange-50' : ''}`}>
            <CardHeader className="p-4">
              <div className="flex items-start gap-4">
                <RadioGroupItem value="shared" id="shared" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="shared" className="cursor-pointer font-bold text-[#1E3A5F]">
                    Shared Deployment
                  </Label>
                  <CardDescription className="mt-1 text-xs">
                    Multi-tenant deployment with shared database. Cost-effective and managed backups.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>

          <Card className={`cursor-pointer transition-all hover:bg-gray-50 ${data.deploymentModel === 'isolated' ? 'border-[#FF6B35] ring-1 ring-[#FF6B35] bg-orange-50' : ''}`}>
            <CardHeader className="p-4">
              <div className="flex items-start gap-4">
                <RadioGroupItem value="isolated" id="isolated" className="mt-1" />
                <div className="flex-1">
                  <Label htmlFor="isolated" className="cursor-pointer font-bold text-[#1E3A5F]">
                    Isolated Deployment
                  </Label>
                  <CardDescription className="mt-1 text-xs">
                    Dedicated database instance and portal. Maximum security and isolation.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
          </Card>
        </RadioGroup>
      </div>

      {/* Subscription Plan Section */}
      <div className="space-y-2">
        <Label className="text-base font-medium">
          Subscription Plan <span className="text-destructive">*</span>
        </Label>
        <Select
          value={data.subscriptionPlanId || ''}
          onValueChange={(value) => onChange({ subscriptionPlanId: value })}
          disabled={isLoadingPlans}
        >
          <SelectTrigger>
            <SelectValue placeholder={isLoadingPlans ? "Loading plans..." : "Select a subscription plan"} />
          </SelectTrigger>
          <SelectContent>
            {plans.map((plan) => {
              const { price, currency } = getPlanPrice(plan);
              return (
                <SelectItem key={plan.id} value={plan.id}>
                  {plan.name} - {currency} {price}/{plan.billingCycle}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
        {plansError && <p className="text-xs text-red-500">{plansError}</p>}
      </div>

      {/* Subdomain Section */}
      <div className="space-y-4 pt-4 border-t">
        <div>
          <Label htmlFor="subdomain" className="text-base font-medium">
            Tenant Portal URL <span className="text-destructive">*</span>
          </Label>
          <p className="text-xs text-muted-foreground mb-2">
            Unique subdomain for portal access.
          </p>
          <div className="flex items-center space-x-2">
            <Input
              id="subdomain"
              value={subdomain}
              onChange={(e) => handleSubdomainChange(e.target.value)}
              placeholder="hospital-name"
              className="flex-1"
              maxLength={63}
            />
            <span className="text-sm text-gray-500 whitespace-nowrap">.healthai.com</span>
          </div>

          {/* Subdomain Status Messages */}
          {subdomain && subdomain.length >= 3 && (
            <div className="mt-2 space-y-2">
              {subdomainStatus === 'checking' && (
                <div className="flex items-center text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Checking availability...
                </div>
              )}
              {subdomainStatus === 'available' && (
                <div className="flex items-center text-sm text-green-600">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Available
                </div>
              )}
              {(subdomainStatus === 'taken' || subdomainStatus === 'invalid') && (
                <div className="flex items-center text-sm text-red-600">
                  <XCircle className="w-4 h-4 mr-2" />
                  {subdomainErrors.length > 0 ? subdomainErrors[0] : 'Not available'}
                </div>
              )}
              {/* Suggestions */}
              {suggestions.length > 0 && (
                <div className="space-y-1 mt-2">
                  <p className="text-xs text-gray-600">Suggestions:</p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => handleSuggestionClick(suggestion)}
                        className="px-2 py-1 text-xs bg-blue-50 text-blue-700 rounded hover:bg-blue-100"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
