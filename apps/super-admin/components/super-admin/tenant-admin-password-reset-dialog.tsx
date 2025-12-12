"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui"
import { Input } from "@/components/ui"
import { Label } from "@/components/ui"
import { Switch } from "@/components/ui"
import { Textarea } from "@/components/ui"
import { useToast } from "@/components/ui"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui"
import { Badge } from "@/components/ui"
import { Loader2, RefreshCw, Eye, EyeOff, Mail, Shield, AlertCircle, CheckCircle } from "lucide-react"

interface TenantAdmin {
  id: string
  name: string
  email: string
  phone?: string
  role: string
  status: string
}

interface TenantAdminPasswordResetDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  admin: TenantAdmin | null
  tenantId: string
  tenantName: string
  onSuccess?: () => void
}

interface PasswordStrengthResult {
  score: number
  feedback: string[]
  isValid: boolean
  meetsMinimumRequirements: boolean
}

export function TenantAdminPasswordResetDialog({
  open,
  onOpenChange,
  admin,
  tenantId,
  tenantName,
  onSuccess
}: TenantAdminPasswordResetDialogProps) {
  const { toast } = useToast()
  const [activeTab, setActiveTab] = useState("generate")
  const [isLoading, setIsLoading] = useState(false)
  const [generatedPassword, setGeneratedPassword] = useState("")
  const [customPassword, setCustomPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [sendEmail, setSendEmail] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState<PasswordStrengthResult | null>(null)
  const [emailConfig, setEmailConfig] = useState<any>(null)
  const [isLoadingConfig, setIsLoadingConfig] = useState(false)

  // Reset form when dialog opens/closes
  useEffect(() => {
    if (open) {
      setActiveTab("generate")
      setGeneratedPassword("")
      setCustomPassword("")
      setConfirmPassword("")
      setSendEmail(true)
      setShowPassword(false)
      setShowConfirmPassword(false)
      setPasswordStrength(null)
      loadEmailConfig()
      generateNewPassword()
    }
  }, [open])

  // Validate custom password
  useEffect(() => {
    if (customPassword) {
      validatePassword(customPassword)
    } else {
      setPasswordStrength(null)
    }
  }, [customPassword])

  const loadEmailConfig = async () => {
    setIsLoadingConfig(true)
    try {
      const response = await fetch('/api/settings/email-config')
      if (response.ok) {
        const config = await response.json()
        setEmailConfig(config)
        setSendEmail(config?.emailSendingEnabled || false)
      }
    } catch (error) {
      console.error('Failed to load email config:', error)
    } finally {
      setIsLoadingConfig(false)
    }
  }

  const generateNewPassword = async () => {
    try {
      const response = await fetch('/api/settings/generate-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'tenant_admin' })
      })
      
      if (response.ok) {
        const data = await response.json()
        setGeneratedPassword(data.password)
      }
    } catch (error) {
      console.error('Failed to generate password:', error)
      toast({
        title: "Error",
        description: "Failed to generate password. Please try again.",
        variant: "destructive",
      })
    }
  }

  const validatePassword = async (password: string) => {
    try {
      const response = await fetch('/api/settings/validate-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, type: 'tenant_admin' })
      })
      
      if (response.ok) {
        const result = await response.json()
        setPasswordStrength(result)
      }
    } catch (error) {
      console.error('Failed to validate password:', error)
    }
  }

  const handlePasswordReset = async () => {
    if (!admin) return

    const password = activeTab === "generate" ? generatedPassword : customPassword
    
    if (!password) {
      toast({
        title: "Error",
        description: "Please provide a password.",
        variant: "destructive",
      })
      return
    }

    if (activeTab === "custom") {
      if (password !== confirmPassword) {
        toast({
          title: "Error",
          description: "Passwords do not match.",
          variant: "destructive",
        })
        return
      }

      if (!passwordStrength?.isValid) {
        toast({
          title: "Error",
          description: "Password does not meet security requirements.",
          variant: "destructive",
        })
        return
      }
    }

    setIsLoading(true)
    try {
      const response = await fetch(
        `/api/tenants/${tenantId}/admins/${admin.id}/reset-password`,
        {
          method: "POST",
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            generatePassword: activeTab === "generate",
            customPassword: activeTab === "custom" ? password : undefined,
            sendEmail
          })
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to reset password")
      }

      const result = await response.json()

      if (sendEmail) {
        toast({
          title: "Success",
          description: `Password reset email sent to ${admin.email}`,
        })
      } else {
        toast({
          title: "Success",
          description: "Password has been reset successfully. Please share the new password securely with the administrator.",
        })
      }

      onSuccess?.()
      onOpenChange(false)
    } catch (error) {
      console.error("Error resetting password:", error)
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to reset password",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getPasswordStrengthColor = (score: number) => {
    if (score <= 1) return "text-red-600"
    if (score <= 2) return "text-orange-600"
    if (score <= 3) return "text-yellow-600"
    return "text-green-600"
  }

  const getPasswordStrengthText = (score: number) => {
    if (score <= 1) return "Very Weak"
    if (score <= 2) return "Weak"
    if (score <= 3) return "Good"
    return "Strong"
  }

  if (!admin) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Reset Administrator Password</DialogTitle>
          <DialogDescription>
            Reset password for {admin.name} ({admin.email}) in {tenantName}
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="generate">Generate Password</TabsTrigger>
            <TabsTrigger value="custom">Custom Password</TabsTrigger>
          </TabsList>

          <TabsContent value="generate" className="space-y-4">
            <div className="space-y-3">
              <Label>Generated Password</Label>
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Input
                    type={showPassword ? "text" : "password"}
                    value={generatedPassword}
                    readOnly
                    className="font-mono pr-20"
                  />
                  <div className="absolute right-1 top-1 flex gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowPassword(!showPassword)}
                      className="h-8 w-8 p-0"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={generateNewPassword}
                  disabled={isLoading}
                >
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                A secure password has been generated automatically. Click the refresh button to generate a new one.
              </p>
            </div>
          </TabsContent>

          <TabsContent value="custom" className="space-y-4">
            <div className="space-y-3">
              <Label htmlFor="customPassword">New Password</Label>
              <div className="relative">
                <Input
                  id="customPassword"
                  type={showPassword ? "text" : "password"}
                  value={customPassword}
                  onChange={(e) => setCustomPassword(e.target.value)}
                  placeholder="Enter new password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1 top-1 h-8 w-8 p-0"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>

              {passwordStrength && (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">Password Strength:</span>
                    <Badge 
                      variant={passwordStrength.isValid ? "default" : "destructive"}
                      className={passwordStrength.isValid ? "bg-green-100 text-green-800" : ""}
                    >
                      {getPasswordStrengthText(passwordStrength.score)}
                    </Badge>
                  </div>
                  {passwordStrength.feedback.length > 0 && (
                    <div className="space-y-1">
                      {passwordStrength.feedback.map((feedback, index) => (
                        <div key={index} className="flex items-start gap-2 text-sm">
                          {passwordStrength.isValid ? (
                            <CheckCircle className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                          ) : (
                            <AlertCircle className="h-4 w-4 text-red-600 mt-0.5 flex-shrink-0" />
                          )}
                          <span className={passwordStrength.isValid ? "text-green-700" : "text-red-700"}>
                            {feedback}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-3">
              <Label htmlFor="confirmPassword">Confirm Password</Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="pr-10"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-1 top-1 h-8 w-8 p-0"
                >
                  {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {customPassword && confirmPassword && customPassword !== confirmPassword && (
                <div className="flex items-center gap-2 text-sm text-red-600">
                  <AlertCircle className="h-4 w-4" />
                  <span>Passwords do not match</span>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Email Configuration */}
        <div className="space-y-3 pt-4 border-t">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <Label>Email Notification</Label>
              <p className="text-sm text-muted-foreground">
                Send the new password to the administrator via email
              </p>
            </div>
            <Switch
              checked={sendEmail}
              onCheckedChange={setSendEmail}
              disabled={isLoadingConfig || !emailConfig?.emailSendingEnabled}
            />
          </div>

          {!emailConfig?.emailSendingEnabled && (
            <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-yellow-800">Email sending is disabled</p>
                <p className="text-yellow-700">
                  Configure email settings in the Settings page to enable email notifications.
                  The password will be displayed for manual sharing.
                </p>
              </div>
            </div>
          )}

          {sendEmail && emailConfig?.emailSendingEnabled && (
            <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <Mail className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-blue-800">Email will be sent</p>
                <p className="text-blue-700">
                  A welcome email with login instructions will be sent to {admin.email}
                </p>
              </div>
            </div>
          )}

          {!sendEmail && (
            <div className="flex items-start gap-2 p-3 bg-orange-50 border border-orange-200 rounded-lg">
              <Shield className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-orange-800">Manual password sharing</p>
                <p className="text-orange-700">
                  The password will be displayed after reset. Please share it securely with the administrator.
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button
            onClick={handlePasswordReset}
            disabled={isLoading || (activeTab === "custom" && (!passwordStrength?.isValid || customPassword !== confirmPassword))}
            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Resetting...
              </>
            ) : (
              <>
                <RefreshCw className="mr-2 h-4 w-4" />
                Reset Password
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}