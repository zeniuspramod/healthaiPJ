'use client'

import React, { useState, useEffect } from 'react'
import {
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Input,
    Label,
    Progress,
    useToast,
    Badge,
    Switch,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@healthai/ui"
import {
    Shield,
    Eye,
    EyeOff,
    CheckCircle,
    XCircle,
    AlertTriangle,
    Key,
    Lock,
    Smartphone
} from 'lucide-react'
import Image from 'next/image'

interface PasswordStrength {
    score: number
    feedback: string[]
    requirements: {
        length: boolean
        uppercase: boolean
        lowercase: boolean
        numbers: boolean
        special: boolean
    }
}

export function AccountSettings() {
    const [currentPassword, setCurrentPassword] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [confirmPassword, setConfirmPassword] = useState('')
    const [showCurrentPassword, setShowCurrentPassword] = useState(false)
    const [showNewPassword, setShowNewPassword] = useState(false)
    const [showConfirmPassword, setShowConfirmPassword] = useState(false)
    const [loading, setLoading] = useState(false)
    const [passwordStrength, setPasswordStrength] = useState<PasswordStrength>({
        score: 0,
        feedback: [],
        requirements: {
            length: false,
            uppercase: false,
            lowercase: false,
            numbers: false,
            special: false
        }
    })

    // MFA State
    const [mfaEnabled, setMfaEnabled] = useState(false)
    const [isMfaLoading, setIsMfaLoading] = useState(true)
    const [showMfaSetup, setShowMfaSetup] = useState(false)
    const [mfaSecret, setMfaSecret] = useState('')
    const [mfaQrCode, setMfaQrCode] = useState('')
    const [mfaToken, setMfaToken] = useState('')
    const [isVerifyingMfa, setIsVerifyingMfa] = useState(false)

    const { toast } = useToast()

    useEffect(() => {
        fetchMfaStatus()
    }, [])

    const fetchMfaStatus = async () => {
        try {
            const response = await fetch('/api/auth/mfa/status')
            if (response.ok) {
                const data = await response.json()
                setMfaEnabled(data.enabled)
            }
        } catch (error) {
            console.error('Failed to fetch MFA status', error)
        } finally {
            setIsMfaLoading(false)
        }
    }

    const validatePasswordStrength = (password: string): PasswordStrength => {
        const requirements = {
            length: password.length >= 8,
            uppercase: /[A-Z]/.test(password),
            lowercase: /[a-z]/.test(password),
            numbers: /\d/.test(password),
            special: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)
        }

        const score = Object.values(requirements).filter(Boolean).length
        const feedback: string[] = []

        if (!requirements.length) feedback.push('Password must be at least 8 characters long')
        if (!requirements.uppercase) feedback.push('Include at least one uppercase letter')
        if (!requirements.lowercase) feedback.push('Include at least one lowercase letter')
        if (!requirements.numbers) feedback.push('Include at least one number')
        if (!requirements.special) feedback.push('Include at least one special character')

        return {
            score: (score / 5) * 100,
            feedback,
            requirements
        }
    }

    const handleNewPasswordChange = (value: string) => {
        setNewPassword(value)
        setPasswordStrength(validatePasswordStrength(value))
    }

    const getStrengthLabel = (score: number) => {
        if (score < 40) return 'Weak'
        if (score < 70) return 'Fair'
        if (score < 90) return 'Good'
        return 'Strong'
    }

    const isFormValid = () => {
        return (
            currentPassword.trim() !== '' &&
            newPassword.trim() !== '' &&
            confirmPassword.trim() !== '' &&
            newPassword === confirmPassword &&
            passwordStrength.score === 100
        )
    }

    const handlePasswordChange = async () => {
        if (!isFormValid()) {
            toast({
                title: 'Validation Error',
                description: 'Please ensure all fields are filled correctly and passwords match',
                variant: 'destructive'
            })
            return
        }

        try {
            setLoading(true)

            const response = await fetch('/api/auth/change-password', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    currentPassword,
                    newPassword,
                    confirmPassword
                })
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Password changed successfully'
                })

                // Clear form
                setCurrentPassword('')
                setNewPassword('')
                setConfirmPassword('')
                setPasswordStrength({
                    score: 0,
                    feedback: [],
                    requirements: {
                        length: false,
                        uppercase: false,
                        lowercase: false,
                        numbers: false,
                        special: false
                    }
                })
            } else {
                const error = await response.json()
                toast({
                    title: 'Error',
                    description: error.error || 'Failed to change password',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to change password',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    const generateSecurePassword = () => {
        const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+"
        let password = ""
        for (let i = 0; i < 16; i++) {
            password += chars.charAt(Math.floor(Math.random() * chars.length))
        }
        // Ensure all requirements are met
        if (validatePasswordStrength(password).score < 100) {
            generateSecurePassword() // Recursive retry (rarely needed)
            return
        }
        handleNewPasswordChange(password)
        setConfirmPassword(password)
        toast({
            title: 'Password Generated',
            description: 'A secure password has been generated for you'
        })
    }

    const handleMfaToggle = async (checked: boolean) => {
        if (checked) {
            // Start Setup
            try {
                const response = await fetch('/api/auth/mfa/setup', { method: 'POST' })
                if (response.ok) {
                    const data = await response.json()
                    setMfaSecret(data.secret)
                    setMfaQrCode(data.qrCode)
                    setShowMfaSetup(true)
                } else {
                    toast({
                        title: 'Error',
                        description: 'Failed to start MFA setup',
                        variant: 'destructive'
                    })
                }
            } catch (error) {
                toast({
                    title: 'Error',
                    description: 'Failed to connect to server',
                    variant: 'destructive'
                })
            }
        } else {
            // Disable MFA
            try {
                const response = await fetch('/api/auth/mfa/disable', { method: 'POST' })
                if (response.ok) {
                    setMfaEnabled(false)
                    toast({
                        title: 'MFA Disabled',
                        description: 'Two-factor authentication has been disabled.'
                    })
                } else {
                    toast({
                        title: 'Error',
                        description: 'Failed to disable MFA',
                        variant: 'destructive'
                    })
                }
            } catch (error) {
                toast({
                    title: 'Error',
                    description: 'Failed to connect to server',
                    variant: 'destructive'
                })
            }
        }
    }

    const verifyAndEnableMfa = async () => {
        if (!mfaToken || mfaToken.length !== 6) return

        setIsVerifyingMfa(true)
        try {
            const response = await fetch('/api/auth/mfa/enable', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token: mfaToken, secret: mfaSecret })
            })

            if (response.ok) {
                setMfaEnabled(true)
                setShowMfaSetup(false)
                setMfaToken('')
                toast({
                    title: 'MFA Enabled',
                    description: 'Two-factor authentication is now active.'
                })
            } else {
                const error = await response.json()
                toast({
                    title: 'Verification Failed',
                    description: error.error || 'Invalid code. Please try again.',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'An error occurred during verification',
                variant: 'destructive'
            })
        } finally {
            setIsVerifyingMfa(false)
        }
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Lock className="h-5 w-5" />
                        Change Password
                    </CardTitle>
                    <CardDescription>
                        Update your account password
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    {/* Current Password */}
                    <div className="space-y-2">
                        <Label htmlFor="currentPassword">Current Password</Label>
                        <div className="relative">
                            <Input
                                id="currentPassword"
                                type={showCurrentPassword ? 'text' : 'password'}
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="Enter your current password"
                                className="pr-10"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            >
                                {showCurrentPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </Button>
                        </div>
                    </div>

                    {/* New Password */}
                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <Label htmlFor="newPassword">New Password</Label>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={generateSecurePassword}
                            >
                                <Key className="h-4 w-4 mr-2" />
                                Generate
                            </Button>
                        </div>
                        <div className="relative">
                            <Input
                                id="newPassword"
                                type={showNewPassword ? 'text' : 'password'}
                                value={newPassword}
                                onChange={(e) => handleNewPasswordChange(e.target.value)}
                                placeholder="Enter your new password"
                                className="pr-10"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowNewPassword(!showNewPassword)}
                            >
                                {showNewPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </Button>
                        </div>

                        {/* Password Strength Indicator */}
                        {newPassword && (
                            <div className="space-y-3">
                                <div className="space-y-2">
                                    <div className="flex items-center justify-between text-sm">
                                        <span>Password Strength</span>
                                        <Badge variant={passwordStrength.score === 100 ? 'default' : 'secondary'}>
                                            {getStrengthLabel(passwordStrength.score)}
                                        </Badge>
                                    </div>
                                    <Progress
                                        value={passwordStrength.score}
                                        className="h-2"
                                    />
                                </div>

                                {/* Requirements Checklist */}
                                <div className="grid grid-cols-1 gap-2 text-sm">
                                    <div className="flex items-center gap-2">
                                        {passwordStrength.requirements.length ? (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <XCircle className="h-4 w-4 text-red-500" />
                                        )}
                                        <span className={passwordStrength.requirements.length ? 'text-green-700' : 'text-red-700'}>
                                            At least 8 characters
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {passwordStrength.requirements.uppercase ? (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <XCircle className="h-4 w-4 text-red-500" />
                                        )}
                                        <span className={passwordStrength.requirements.uppercase ? 'text-green-700' : 'text-red-700'}>
                                            Uppercase letter (A-Z)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {passwordStrength.requirements.lowercase ? (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <XCircle className="h-4 w-4 text-red-500" />
                                        )}
                                        <span className={passwordStrength.requirements.lowercase ? 'text-green-700' : 'text-red-700'}>
                                            Lowercase letter (a-z)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {passwordStrength.requirements.numbers ? (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <XCircle className="h-4 w-4 text-red-500" />
                                        )}
                                        <span className={passwordStrength.requirements.numbers ? 'text-green-700' : 'text-red-700'}>
                                            Number (0-9)
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {passwordStrength.requirements.special ? (
                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                        ) : (
                                            <XCircle className="h-4 w-4 text-red-500" />
                                        )}
                                        <span className={passwordStrength.requirements.special ? 'text-green-700' : 'text-red-700'}>
                                            Special character (!@#$%^&*)
                                        </span>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Confirm Password */}
                    <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <div className="relative">
                            <Input
                                id="confirmPassword"
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Confirm your new password"
                                className="pr-10"
                            />
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                                {showConfirmPassword ? (
                                    <EyeOff className="h-4 w-4" />
                                ) : (
                                    <Eye className="h-4 w-4" />
                                )}
                            </Button>
                        </div>

                        {/* Password Match Indicator */}
                        {confirmPassword && (
                            <div className="flex items-center gap-2 text-sm">
                                {newPassword === confirmPassword ? (
                                    <>
                                        <CheckCircle className="h-4 w-4 text-green-500" />
                                        <span className="text-green-700">Passwords match</span>
                                    </>
                                ) : (
                                    <>
                                        <XCircle className="h-4 w-4 text-red-500" />
                                        <span className="text-red-700">Passwords do not match</span>
                                    </>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex justify-end gap-3">
                        <Button
                            variant="outline"
                            onClick={() => {
                                setCurrentPassword('')
                                setNewPassword('')
                                setConfirmPassword('')
                                setPasswordStrength({
                                    score: 0,
                                    feedback: [],
                                    requirements: {
                                        length: false,
                                        uppercase: false,
                                        lowercase: false,
                                        numbers: false,
                                        special: false
                                    }
                                })
                            }}
                        >
                            Clear Form
                        </Button>
                        <Button
                            onClick={handlePasswordChange}
                            disabled={!isFormValid() || loading}
                            className="bg-primary hover:bg-primary/90"
                        >
                            {loading ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                    Changing Password...
                                </>
                            ) : (
                                <>
                                    <Lock className="h-4 w-4 mr-2" />
                                    Change Password
                                </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* MFA Card */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <Smartphone className="h-5 w-5" />
                                Two-Factor Authentication (MFA)
                            </CardTitle>
                            <CardDescription>
                                Add an extra layer of security to your account
                            </CardDescription>
                        </div>

                        <div className="flex items-center gap-2">
                            {isMfaLoading ? (
                                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                            ) : (
                                <>
                                    <Label htmlFor="mfa-toggle" className="text-sm font-medium">
                                        {mfaEnabled ? 'Enabled' : 'Disabled'}
                                    </Label>
                                    <Switch
                                        id="mfa-toggle"
                                        checked={mfaEnabled}
                                        onCheckedChange={handleMfaToggle}
                                    />
                                </>
                            )}
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                        <div className={`mt-0.5 p-1 rounded-full ${mfaEnabled ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'}`}>
                            <Shield className="h-4 w-4" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-medium">
                                {mfaEnabled ? 'Your account is secured with MFA' : 'MFA is currently disabled'}
                            </p>
                            <p className="text-sm text-muted-foreground">
                                Two-factor authentication adds an additional layer of security to your account by requiring more than just a password to log in.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Password Policy Card */}
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <AlertTriangle className="h-5 w-5" />
                        Password Policy
                    </CardTitle>
                    <CardDescription>
                        Security requirements for your password
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="space-y-3 text-sm">
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>Minimum 8 characters in length</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>Must contain uppercase letters (A-Z)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>Must contain lowercase letters (a-z)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>Must contain numbers (0-9)</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span>Must contain special characters (!@#$%^&*)</span>
                        </div>
                    </div>
                </CardContent>
            </Card>


            {/* MFA Setup Dialog */}
            <Dialog open={showMfaSetup} onOpenChange={(open) => !open && setShowMfaSetup(false)}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Setup Two-Factor Authentication</DialogTitle>
                        <DialogDescription>
                            Scan the QR code below with your Authenticator app (like Google Authenticator or Microsoft Authenticator).
                        </DialogDescription>
                    </DialogHeader>
                    <div className="flex flex-col items-center justify-center space-y-4 py-4">
                        {mfaQrCode && (
                            <div className="bg-white p-4 rounded-lg shadow-sm border">
                                <Image src={mfaQrCode} alt="MFA QR Code" width={192} height={192} className="w-48 h-48" />
                            </div>
                        )}

                        <div className="text-center space-y-2">
                            <p className="text-sm text-muted-foreground">
                                Or enter this code manually:
                            </p>
                            <code className="bg-muted px-2 py-1 rounded text-sm font-mono select-all">
                                {mfaSecret}
                            </code>
                        </div>

                        <div className="w-full space-y-2 pt-4">
                            <Label htmlFor="verification-code">Verification Code</Label>
                            <Input
                                id="verification-code"
                                placeholder="000000"
                                value={mfaToken}
                                onChange={(e) => setMfaToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                className="text-center text-lg tracking-widest"
                                maxLength={6}
                            />
                            <p className="text-xs text-muted-foreground text-center">
                                Enter the 6-digit code from your app to verify and enable MFA.
                            </p>
                        </div>
                    </div>
                    <DialogFooter className="flex-col sm:justify-between sm:flex-row gap-2">
                        <Button variant="ghost" onClick={() => setShowMfaSetup(false)}>
                            Cancel
                        </Button>
                        <Button
                            onClick={verifyAndEnableMfa}
                            disabled={mfaToken.length !== 6 || isVerifyingMfa}
                            className="bg-primary hover:bg-primary/90"
                        >
                            {isVerifyingMfa ? 'Verifying...' : 'Verify & Enable'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
