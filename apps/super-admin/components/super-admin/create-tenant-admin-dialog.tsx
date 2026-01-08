"use client"

import { useState } from "react"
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
  RadioGroup,
  RadioGroupItem,
  useToast,
} from "@healthai/ui"
import { Loader2, UserPlus, Copy, Check, AlertTriangle, Database, Key, Shuffle } from "lucide-react"

interface CreateTenantAdminDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  tenantId: string
  tenantName: string
  deploymentModel?: string
  country?: string
  onSuccess?: () => void
}

export function CreateTenantAdminDialog({
  open,
  onOpenChange,
  tenantId,
  tenantName,
  deploymentModel = 'shared',
  country = 'USA',
  onSuccess,
}: CreateTenantAdminDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  })
  // Removed password state (kept for copy functionality)
  const [copiedPassword, setCopiedPassword] = useState(false)
  const [createdAdmin, setCreatedAdmin] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDatabaseError, setIsDatabaseError] = useState(false)
  const [emailDeliveryStatus, setEmailDeliveryStatus] = useState<'pending' | 'sent' | 'failed' | null>(null)
  const { toast } = useToast()

  // Phone validation based on country
  const validatePhone = (phone: string, countryCode: string): boolean => {
    if (!phone) return true // Optional field, but if present must be valid

    // Simple regex mapping for common countries (expand as needed)
    const patterns: Record<string, RegExp> = {
      'USA': /^\+?1?\d{10}$/,
      'IN': /^\+?91?\d{10}$/,
      'UK': /^\+?44?\d{10,11}$/,
      'CA': /^\+?1?\d{10}$/,
      'AU': /^\+?61?\d{9}$/,
    }

    // Default to generic international format +[1-9] followed by 6-14 digits
    const defaultPattern = /^\+?[1-9]\d{6,14}$/

    const pattern = patterns[countryCode] || defaultPattern
    return pattern.test(phone.replace(/[\s()-]/g, '')) // Strip format chars for check
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setIsDatabaseError(false)
    setEmailDeliveryStatus('pending')

    // Validate phone (Mandatory)
    if (!formData.phone) {
      setError("Phone number is required")
      setIsLoading(false)
      return
    }

    if (!validatePhone(formData.phone, country)) {
      setError(`Invalid phone number format for ${country || 'selected country'}`)
      setIsLoading(false)
      return
    }

    try {
      const requestBody = {
        ...formData,
        passwordMethod: 'generate', // Forced to generate for activation link flow
      }

      const response = await fetch(`/api/tenants/${tenantId}/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      })

      if (!response.ok) {
        const errorData = await response.json()
        const errorMessage = errorData.error?.message || "Failed to create tenant admin"

        // Check for database connectivity errors
        if (errorMessage.includes('database') ||
          errorMessage.includes('connection') ||
          errorMessage.includes('Connection string required') ||
          errorMessage.includes('Incomplete database configuration') ||
          errorMessage.includes('Failed to connect')) {
          setIsDatabaseError(true)
          setError(errorMessage)
        } else {
          setError(errorMessage)
        }

        setEmailDeliveryStatus(null)
        return
      }

      const result = await response.json()
      setCreatedAdmin(result)
      setEmailDeliveryStatus('sent')

      toast({
        title: "Administrator Created Successfully",
        description: `Admin account created for ${formData.firstName} ${formData.lastName}`,
      })

      if (onSuccess) {
        onSuccess()
      }
    } catch (error) {
      console.error("Error creating tenant admin:", error)
      const errorMessage = error instanceof Error ? error.message : "Failed to create tenant admin"

      // Check if it's a network or database error
      if (errorMessage.includes('fetch') || errorMessage.includes('network')) {
        setIsDatabaseError(true)
      }

      setError(errorMessage)
      setEmailDeliveryStatus('failed')

      toast({
        title: "Error Creating Administrator",
        description: errorMessage,
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyPassword = () => {
    if (createdAdmin?.temporaryPassword) {
      navigator.clipboard.writeText(createdAdmin.temporaryPassword)
      setCopiedPassword(true)
      setTimeout(() => setCopiedPassword(false), 2000)
      toast({
        title: "Password Copied",
        description: "Temporary password copied to clipboard",
      })
    }
  }

  const handleClose = () => {
    setFormData({ firstName: "", lastName: "", email: "", phone: "" })
    setCreatedAdmin(null)
    setError(null)
    setIsDatabaseError(false)
    setEmailDeliveryStatus(null)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-[#1E3A5F]">
            {createdAdmin ? "Admin Created Successfully" : "Create Tenant Administrator"}
          </DialogTitle>
          <DialogDescription>
            {createdAdmin
              ? "Administrator account has been created successfully"
              : `Create an administrator account for ${tenantName}`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {createdAdmin ? (
            <div className="space-y-4">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-semibold text-green-900 mb-2">✅ Administrator Account Created Successfully</h4>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="text-green-700 font-medium">Name:</span>{" "}
                    <span className="text-green-900">
                      {createdAdmin.user.name}
                    </span>
                  </div>
                  <div>
                    <span className="text-green-700 font-medium">Email:</span>{" "}
                    <span className="text-green-900">{createdAdmin.user.email}</span>
                  </div>
                  <div>
                    <span className="text-green-700 font-medium">Role:</span>{" "}
                    <span className="text-green-900 capitalize">{createdAdmin.user.role}</span>
                  </div>
                  <div>
                    <span className="text-green-700 font-medium">Database:</span>{" "}
                    <span className="text-green-900 capitalize">
                      {deploymentModel === 'isolated' ? 'Isolated Database' : 'Shared Database'}
                    </span>
                  </div>
                  {createdAdmin.passwordExpiresAt && (
                    <div>
                      <span className="text-green-700 font-medium">Password Expires:</span>{" "}
                      <span className="text-green-900">
                        {new Date(createdAdmin.passwordExpiresAt).toLocaleDateString()}
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-900 mb-2">
                  🚀 Activation Link Sent
                </h4>
                <p className="text-sm text-yellow-900">
                  An activation email has been sent to the administrator. They will need to click the link to set their password and activate their account.
                </p>
                <p className="text-xs text-yellow-700 mt-2">
                  ⚠️ The activation link expires in 24 hours.
                </p>
              </div>

              {/* Email Delivery Status */}
              {emailDeliveryStatus === 'sent' && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-semibold text-blue-900 mb-2">📧 Welcome Email Sent</h4>
                  <p className="text-sm text-blue-900">
                    A welcome email with login instructions and the temporary password has been successfully sent to{" "}
                    <strong>{createdAdmin.user.email}</strong>.
                  </p>
                  <p className="text-xs text-blue-700 mt-2">
                    The administrator can use these credentials to log into the tenant portal.
                  </p>
                </div>
              )}

              {emailDeliveryStatus === 'failed' && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <h4 className="font-semibold text-orange-900 mb-2">⚠️ Email Delivery Issue</h4>
                  <p className="text-sm text-orange-900">
                    The administrator account was created successfully, but there was an issue sending the welcome email to{" "}
                    <strong>{createdAdmin.user.email}</strong>.
                  </p>
                  <p className="text-xs text-orange-700 mt-2">
                    Please manually share the temporary password with the administrator.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <form id="admin-form" onSubmit={handleSubmit} className="space-y-4">
              {/* Error Display */}
              {error && (
                <div className={`rounded-lg p-4 mb-4 ${isDatabaseError
                  ? 'bg-red-50 border border-red-200'
                  : 'bg-orange-50 border border-orange-200'
                  }`}>
                  <div className="flex items-start gap-3">
                    {isDatabaseError ? (
                      <Database className="h-5 w-5 text-red-600 mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="h-5 w-5 text-orange-600 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1">
                      <h4 className={`font-semibold mb-2 ${isDatabaseError ? 'text-red-900' : 'text-orange-900'
                        }`}>
                        {isDatabaseError ? 'Database Connection Error' : 'Error Creating Administrator'}
                      </h4>
                      <p className={`text-sm ${isDatabaseError ? 'text-red-800' : 'text-orange-800'
                        }`}>
                        {error}
                      </p>
                      {isDatabaseError && (
                        <div className="mt-3 text-sm text-red-700">
                          <p className="font-medium mb-1">Possible solutions:</p>
                          <ul className="list-disc list-inside space-y-1 text-xs">
                            <li>Check the database configuration in the Database tab</li>
                            <li>Verify the database server is running and accessible</li>
                            <li>Ensure the connection credentials are correct</li>
                            <li>Test the database connection before creating administrators</li>
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-4 pb-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName">
                      First Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                      placeholder="John"
                      required
                      disabled={isLoading}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName">
                      Last Name <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                      placeholder="Doe"
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">
                    Email <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="john.doe@example.com"
                    required
                    disabled={isLoading}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">
                    Phone <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder={
                      country === 'IN' ? '+91 98765 43210' :
                        country === 'UK' ? '+44 7911 123456' :
                          country === 'AU' ? '+61 412 345 678' :
                            '+1 (555) 123-4567'
                    }
                    required
                    disabled={isLoading}
                  />
                  <p className="text-xs text-muted-foreground">
                    Required for account recovery and security alerts.
                  </p>
                </div>

                {/* Info Box */}
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 mt-4">
                  <div className="space-y-2 text-sm text-gray-700">
                    <p>
                      <strong>Deployment Model:</strong> {deploymentModel === 'isolated' ? 'Isolated Database' : 'Shared Database'}
                    </p>
                    <p>
                      <strong>Account Creation:</strong> The administrator account will be created in the{" "}
                      {deploymentModel === 'isolated'
                        ? 'tenant\'s dedicated database instance'
                        : 'shared database with tenant-specific access'
                      }.
                    </p>
                    <p>
                      <strong>Credentials:</strong> A secure activation link will be sent to the
                      administrator's email address. They will set their own password upon activation.
                    </p>
                  </div>
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Fixed Footer */}
        <div className="flex-shrink-0 border-t pt-4">
          {createdAdmin ? (
            <DialogFooter>
              <Button onClick={handleClose} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                Done
              </Button>
            </DialogFooter>
          ) : (
            <DialogFooter className="mt-0">
              <Button
                type="button"
                variant="outline"
                onClick={handleClose}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                form="admin-form"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Create Admin
                  </>
                )}
              </Button>
            </DialogFooter>
          )}
        </div>
      </DialogContent>
    </Dialog >
  )
}

