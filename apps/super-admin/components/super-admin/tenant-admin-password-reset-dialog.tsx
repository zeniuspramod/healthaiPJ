"use client"

import { useState, useEffect } from "react"
import {
  Button,
  Input,
  Label,
  Switch,
  Textarea,
  useToast,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Badge,
} from "@healthai/ui"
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
  const [resetResult, setResetResult] = useState<{
    success: boolean
    emailSent: boolean
    password?: string
  } | null>(null)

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
      setResetResult(null)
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
        body: JSON.stringify({ type: 'tenant-admin' })
      })

      if (response.ok) {
        const data = await response.json()
        if (data.passwords && data.passwords.length > 0) {
          setGeneratedPassword(data.passwords[0].password)
        }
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
        body: JSON.stringify({ password, type: 'tenant-admin' })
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
            generatePassword: false, // We always use the password from the UI (whether generated or custom)
            customPassword: password,
            sendEmail
          })
        }
      )

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error?.message || "Failed to reset password")
      }

      const result = await response.json()

      // Set result state to show the success view
      setResetResult(result)

      // We don't close the dialog or call onSuccess yet
      // User will close manually after copying password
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

  // --- RENDER SUCCESS VIEW ---
  if (resetResult) {
    return (
      <Dialog open={open} onOpenChange={(open) => {
        if (!open) {
          setResetResult(null) // Reset local state
          onSuccess?.() // Notify parent only on final close
          onOpenChange(false)
        }
      }}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-green-600">
              <CheckCircle className="h-5 w-5" />
              Password Reset Successful
            </DialogTitle>
            <DialogDescription>
              The password for {admin?.name} has been reset.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {resetResult.emailSent && (
              <div className="bg-blue-50 text-blue-800 p-3 rounded-md text-sm flex gap-2">
                <Mail className="h-4 w-4 mt-0.5" />
                <span>An email has been sent to the user with the new password.</span>
              </div>
            )}

            {resetResult.password && (
              <div className="space-y-2">
                <Label>New Password</Label>
                <div className="flex items-center gap-2">
                  <Input
                    readOnly
                    value={resetResult.password}
                    className="font-mono bg-muted"
                  />
                  <Button
                    size="icon"
                    variant="outline"
                    onClick={() => {
                      if (resetResult.password) {
                        navigator.clipboard.writeText(resetResult.password)
                        toast({ title: "Copied", description: "Password copied to clipboard" })
                      }
                    }}
                  >
                    <RefreshCw className="h-4 w-4 rotate-0 transition-all opacity-0 absolute" />
                    {/* Using RefreshCw as placeholder icon, actually want Copy but library usage unknown. 
                        Let's check imports: 23: import { Loader2, RefreshCw ... } 
                        Copy icon is NOT imported. I should use CheckCircle or just text? 
                        Or just rely on users right-click? 
                        Let's just show the password clearly. 
                        I'll use a standard 'Copy' label button if icon missing.
                    */}
                    <span className="sr-only">Copy</span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 15 15"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-4 w-4"
                    >
                      <path
                        d="M1 9.50006C1 10.3285 1.67157 11.0001 2.5 11.0001H4L4 10.0001H2.5C2.22386 10.0001 2 9.7762 2 9.50006V2.50006C2 2.22392 2.22386 2.00006 2.5 2.00006L9.5 2.00006C9.77614 2.00006 10 2.22392 10 2.50006V4.00006H11V2.50006C11 1.67163 10.3284 1.00006 9.5 1.00006L2.5 1.00006C1.67157 1.00006 1 1.67163 1 2.50006V9.50006ZM5 5.50006C5 4.67163 5.67157 4.00006 6.5 4.00006H12.5C13.3284 4.00006 14 4.67163 14 5.50006V12.5001C14 13.3285 13.3284 14.0001 12.5 14.0001H6.5C5.67157 14.0001 5 13.3285 5 12.5001V5.50006ZM6.5 5.00006H12.5C12.7761 5.00006 13 5.22392 13 5.50006V12.5001C13 12.7762 12.7761 13.0001 12.5 13.0001H6.5C6.22386 13.0001 6 12.7762 6 12.5001V5.50006C6 5.22392 6.22386 5.00006 6.5 5.00006Z"
                        fill="currentColor"
                        fillRule="evenodd"
                        clipRule="evenodd"
                      ></path>
                    </svg>
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Please copy and save this password. It will not be shown again.
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button onClick={() => {
              setResetResult(null)
              onSuccess?.()
              onOpenChange(false)
            }}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    )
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