"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { StepProps } from "../tenant-onboarding-wizard";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { RadioGroup, RadioGroupItem } from "@/components/ui";
import { Label } from "@/components/ui";
import { Input } from "@/components/ui";
import { Database, Shield, CheckCircle, XCircle, Loader2, Globe } from "lucide-react";
import { debounce } from "lodash";



export function DatabaseConfigStep({ data, onChange }: StepProps) {
  const [subdomain, setSubdomain] = useState(data.subdomain || '')
  const [subdomainStatus, setSubdomainStatus] = useState<'idle' | 'checking' | 'available' | 'taken' | 'invalid'>('idle')
  const [subdomainErrors, setSubdomainErrors] = useState<string[]>([])
  const [suggestions, setSuggestions] = useState<string[]>([])

  // Track if we've already set isolated mode to prevent infinite loops
  const hasSetIsolatedMode = useRef(false)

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





  return (
    <div className="space-y-6">
      {/* Subdomain Section */}
      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F] flex items-center gap-2">
            <Globe className="h-5 w-5" />
            Tenant Portal URL
          </h3>
          <p className="text-sm text-muted-foreground">
            Choose a unique subdomain for this tenant's portal access.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="subdomain">Subdomain</Label>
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

          {/* Subdomain Status */}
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
                  {subdomain}.healthai.com is available!
                </div>
              )}

              {(subdomainStatus === 'taken' || subdomainStatus === 'invalid') && (
                <div className="space-y-2">
                  <div className="flex items-center text-sm text-red-600">
                    <XCircle className="w-4 h-4 mr-2" />
                    {subdomainErrors.length > 0 ? subdomainErrors[0] : `${subdomain}.healthai.com is not available`}
                  </div>

                  {/* Show additional errors */}
                  {subdomainErrors.length > 1 && (
                    <div className="ml-6 space-y-1">
                      {subdomainErrors.slice(1).map((error, index) => (
                        <div key={index} className="text-sm text-red-600">
                          • {error}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Show suggestions */}
                  {suggestions.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-sm text-gray-600">Try these instead:</p>
                      <div className="flex flex-wrap gap-2">
                        {suggestions.map((suggestion) => (
                          <button
                            key={suggestion}
                            onClick={() => handleSuggestionClick(suggestion)}
                            className="px-2 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200 transition-colors"
                          >
                            {suggestion}.healthai.com
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Preview */}
          {subdomain && subdomainStatus === 'available' && (
            <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>Portal URL:</strong> https://{subdomain}.healthai.com
              </p>
              <p className="text-xs text-blue-600 mt-1">
                This URL will be used for tenant portal access in the future.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Deployment Model Section */}
      <div>
        <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F]">Deployment Model</h3>
        <p className="text-sm text-muted-foreground">
          Choose the deployment model for this tenant.
        </p>
      </div>

      <RadioGroup
        value={data.deploymentModel || 'shared'}
        onValueChange={(value: string) => onChange({
          deploymentModel: value as 'shared' | 'isolated'
        })}
      >
        <Card className={`cursor-pointer transition-all ${(data.deploymentModel === 'shared' || !data.deploymentModel) ? 'border-[#FF6B35] ring-2 ring-[#FF6B35]' : ''}`}>
          <CardHeader>
            <div className="flex items-start gap-4">
              <RadioGroupItem value="shared" id="shared" />
              <div className="flex-1">
                <Label htmlFor="shared" className="cursor-pointer">
                  <div className="flex items-center gap-2 mb-2">
                    <Database className="h-5 w-5" />
                    <CardTitle className="text-base">Shared Deployment</CardTitle>
                  </div>
                </Label>
                <CardDescription>
                  Multi-tenant deployment with shared database and tenant ID-based isolation.
                  This is the recommended option for most tenants.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pl-14">
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Cost-effective solution</li>
              <li>• Automatic backups managed at system level</li>
              <li>• Tenant ID-based data isolation</li>
              <li>• Suitable for most organizations</li>
            </ul>
          </CardContent>
        </Card>

        <Card className={`cursor-pointer transition-all ${data.deploymentModel === 'isolated' ? 'border-[#FF6B35] ring-2 ring-[#FF6B35]' : ''}`}>
          <CardHeader>
            <div className="flex items-start gap-4">
              <RadioGroupItem value="isolated" id="isolated" />
              <div className="flex-1">
                <Label htmlFor="isolated" className="cursor-pointer">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-5 w-5" />
                    <CardTitle className="text-base">Isolated Deployment</CardTitle>
                  </div>
                </Label>
                <CardDescription>
                  Dedicated infrastructure with separate database instance and portal deployments.
                  Provides maximum isolation and control. <strong>Requires automatic database provisioning.</strong>
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pl-14">
            <ul className="text-sm space-y-1 text-muted-foreground">
              <li>• Complete physical database isolation</li>
              <li>• Dedicated portal instances</li>
              <li>• Automatic database provisioning (no existing database option)</li>
              <li>• Custom backup schedules</li>
              <li>• Independent scaling</li>
              <li>• Recommended for large organizations or compliance requirements</li>
            </ul>
          </CardContent>
        </Card>
      </RadioGroup>

      {/* Database Configuration Section - Only show for isolated deployments */}
      {data.deploymentModel === 'isolated' && (
        <div className="space-y-4 mt-6">
          <div>
            <h3 className="text-lg font-semibold mb-2 text-[#1E3A5F] flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Configuration
            </h3>
            <p className="text-sm text-muted-foreground">
              Isolated deployments automatically provision dedicated database infrastructure for maximum security and isolation.
              <strong> No existing database configuration is available for isolated deployments.</strong>
            </p>
          </div>

          {/* Automatic Database Provisioning Information */}
          <div className="space-y-3 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-3">
              <Database className="h-6 w-6 text-blue-600 mt-0.5" />
              <div>
                <h4 className="text-md font-medium text-blue-800">Automatic Database Provisioning</h4>
                <p className="text-sm text-blue-600 mt-1">
                  A new PostgreSQL database instance will be automatically provisioned for this isolated tenant.
                  This ensures complete data isolation and dedicated resources.
                </p>
                <div className="mt-3 space-y-2">
                  <div className="text-sm text-blue-700">
                    <strong>Provisioning process:</strong>
                  </div>
                  <ul className="text-sm text-blue-700 space-y-1 ml-4">
                    <li>• Tenant record will be created first</li>
                    <li>• Dedicated PostgreSQL database instance will be provisioned</li>
                    <li>• Secure credentials will be automatically generated</li>
                    <li>• Database schema will be initialized with tenant-specific configuration</li>
                    <li>• Connection details will be stored securely and encrypted</li>
                    <li>• Administrator account will be created in the new database</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-800">
                <strong>Fully automated process:</strong> No manual database configuration is required or available.
                The system will handle all database provisioning automatically using secure, tenant-specific naming and credential generation.
              </p>
            </div>

            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg">
              <p className="text-sm text-amber-800">
                <strong>Note:</strong> Isolated deployments cannot use existing database connections.
                All database infrastructure is provisioned automatically to ensure complete isolation.
              </p>
            </div>
          </div>


        </div>
      )}

    </div>
  );
}
