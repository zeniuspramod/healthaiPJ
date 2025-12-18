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
  deploymentModel?: string // Add deployment model to show appropriate messaging
  onSuccess?: () => void
}

export function CreateTenantAdminDialog({
  open,
  onOpenChange,
  tenantId,
  tenantName,
  deploymentModel = 'shared',
  onSuccess,
}: CreateTenantAdminDialogProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  })
  const [passwordMethod, setPasswordMethod] = useState<'generate' | 'manual'>('generate')
  const [manualPassword, setManualPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [passwordValidation, setPasswordValidation] = useState({
    isValid: false,
    errors: [] as string[]
  })
  const [createdAdmin, setCreatedAdmin] = useState<any>(null)
  const [copiedPassword, setCopiedPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isDatabaseError, setIsDatabaseError] = useState(false)
  const [emailDeliveryStatus, setEmailDeliveryStatus] = useState<'pending' | 'sent' | 'failed' | null>(null)
  const { toast } = useToast()

  // Password validation function
  const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
    const errors: string[] = []

    if (password.length < 8) {
      errors.push("Password must be at least 8 characters long")
    }
    if (!/[A-Z]/.test(password)) {
      errors.push("Password must contain at least one uppercase letter")
    }
    if (!/[a-z]/.test(password)) {
      errors.push("Password must contain at least one lowercase letter")
    }
    if (!/\d/.test(password)) {
      errors.push("Password must contain at least one number")
    }
    if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
      errors.push("Password must contain at least one special character")
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }

  // Handle password method change
  const handlePasswordMethodChange = (method: 'generate' | 'manual') => {
    setPasswordMethod(method)
    if (method === 'generate') {
      setManualPassword("")
      setConfirmPassword("")
      setPasswordValidation({ isValid: false, errors: [] })
    }
  }

  // Handle manual password change
  const handleManualPasswordChange = (password: string) => {
    setManualPassword(password)
    const validation = validatePassword(password)
    setPasswordValidation(validation)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)
    setIsDatabaseError(false)
    setEmailDeliveryStatus('pending')

    // Validate manual password if selected
    if (passwordMethod === 'manual') {
      if (!passwordValidation.isValid) {
        setError("Please fix password validation errors before submitting")
        setIsLoading(false)
        return
      }
      if (manualPassword !== confirmPassword) {
        setError("Passwords do not match")
        setIsLoading(false)
        return
      }
    }

    try {
      const requestBody = {
        ...formData,
        passwordMethod,
        ...(passwordMethod === 'manual' && { password: manualPassword })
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
    setPasswordMethod('generate')
    setManualPassword("")
    setConfirmPassword("")
    setPasswordValidation({ isValid: false, errors: [] })
    setCreatedAdmin(null)
    setCopiedPassword(false)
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
              ? "Save the temporary password and share it with the administrator"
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
                  🔑 {passwordMethod === 'manual' ? 'Custom Password Set' : 'Temporary Password Generated'}
                </h4>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-white px-3 py-2 rounded border border-yellow-300 font-mono text-sm">
                    {createdAdmin.temporaryPassword}
                  </code>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyPassword}
                    className="shrink-0"
                  >
                    {copiedPassword ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
                <p className="text-xs text-yellow-700 mt-2">
                  {passwordMethod === 'manual'
                    ? '⚠️ The administrator can use this password to log in immediately. They should change it after first login for security.'
                    : '⚠️ This password will expire in 24 hours. The administrator must change it on first login.'
                  }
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
                  <Label htmlFor="phone">Phone (Optional)</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+1 (555) 123-4567"
                    disabled={isLoading}
                  />
                </div>

                {/* Password Method Selection */}
                <div className="space-y-4">
                  <Label className="text-base font-semibold">Password Setup Method</Label>
                  <RadioGroup
                    value={passwordMethod}
                    onValueChange={handlePasswordMethodChange}
                    disabled={isLoading}
                    className="space-y-3"
                  >
                    <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                      <RadioGroupItem value="generate" id="generate" />
                      <div className="flex items-center space-x-2 flex-1">
                        <Shuffle className="h-4 w-4 text-blue-600" />
                        <Label htmlFor="generate" className="flex-1 cursor-pointer">
                          <div className="font-medium">Generate Secure Password</div>
                          <div className="text-sm text-gray-600">
                            System will create a strong, random password automatically
                          </div>
                        </Label>
                      </div>
                    </div>

                    <div className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50">
                      <RadioGroupItem value="manual" id="manual" />
                      <div className="flex items-center space-x-2 flex-1">
                        <Key className="h-4 w-4 text-green-600" />
                        <Label htmlFor="manual" className="flex-1 cursor-pointer">
                          <div className="font-medium">Set Custom Password</div>
                          <div className="text-sm text-gray-600">
                            Manually specify a password that meets security requirements
                          </div>
                        </Label>
                      </div>
                    </div>
                  </RadioGroup>

                  {/* Manual Password Fields */}
                  {passwordMethod === 'manual' && (
                    <div className="space-y-4 p-4 bg-gray-50 border rounded-lg">
                      <div className="space-y-2">
                        <Label htmlFor="manualPassword">
                          Password <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="manualPassword"
                          type="password"
                          value={manualPassword}
                          onChange={(e) => handleManualPasswordChange(e.target.value)}
                          placeholder="Enter secure password"
                          disabled={isLoading}
                          className={passwordValidation.errors.length > 0 ? "border-red-300" : ""}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">
                          Confirm Password <span className="text-red-500">*</span>
                        </Label>
                        <Input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm password"
                          disabled={isLoading}
                          className={confirmPassword && manualPassword !== confirmPassword ? "border-red-300" : ""}
                        />
                        {confirmPassword && manualPassword !== confirmPassword && (
                          <p className="text-sm text-red-600">Passwords do not match</p>
                        )}
                      </div>

                      {/* Password Requirements */}
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-gray-700">Password Requirements:</Label>
                        <ul className="text-xs space-y-1">
                          {[
                            { check: manualPassword.length >= 8, text: "At least 8 characters" },
                            { check: /[A-Z]/.test(manualPassword), text: "One uppercase letter" },
                            { check: /[a-z]/.test(manualPassword), text: "One lowercase letter" },
                            { check: /\d/.test(manualPassword), text: "One number" },
                            { check: /[!@#$%^&*(),.?":{}|<>]/.test(manualPassword), text: "One special character" }
                          ].map((req, index) => (
                            <li key={index} className={`flex items-center space-x-2 ${req.check ? 'text-green-600' : 'text-gray-500'}`}>
                              <span className={`w-2 h-2 rounded-full ${req.check ? 'bg-green-500' : 'bg-gray-300'}`} />
                              <span>{req.text}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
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
                      <strong>Credentials:</strong> A secure temporary password will be generated and sent to the
                      administrator's email address. They will be required to change it on first login.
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
    </Dialog>
  )
}

