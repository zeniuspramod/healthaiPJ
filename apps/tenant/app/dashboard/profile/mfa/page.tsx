'use client'

import { useState } from 'react'
import { Button, Input, Card, CardContent, CardDescription, CardHeader, CardTitle, Alert, AlertDescription, Badge } from '@healthai/ui'
import { Shield, ShieldCheck, Copy, Eye, EyeOff } from 'lucide-react'

export default function MfaPage() {
    const [mfaEnabled, setMfaEnabled] = useState(false)
    const [isSetupMode, setIsSetupMode] = useState(false)
    const [qrCode, setQrCode] = useState('')
    const [secret, setSecret] = useState('')
    const [token, setToken] = useState('')
    const [backupCodes, setBackupCodes] = useState<string[]>([])
    const [showSecret, setShowSecret] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    const setupMfa = async () => {
        setLoading(true)
        setError('')
        
        try {
            const response = await fetch('/api/auth/mfa/setup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Failed to setup MFA')
            }

            setQrCode(data.qrCode)
            setSecret(data.secret)
            setIsSetupMode(true)
            setSuccess('MFA setup initiated. Scan the QR code with your authenticator app.')
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const verifyAndEnable = async () => {
        if (!token || token.length !== 6) {
            setError('Please enter a valid 6-digit token')
            return
        }

        setLoading(true)
        setError('')

        try {
            const response = await fetch('/api/auth/mfa/verify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, action: 'enable' })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Failed to verify MFA')
            }

            setMfaEnabled(true)
            setIsSetupMode(false)
            setBackupCodes(data.backupCodes || [])
            setSuccess('MFA enabled successfully! Please save your backup codes.')
        } catch (err: any) {
            setError(err.message)
        } finally {
            setLoading(false)
        }
    }

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        setSuccess('Copied to clipboard!')
        setTimeout(() => setSuccess(''), 2000)
    }

    return (
        <div className="container mx-auto p-6 max-w-2xl">
            <div className="mb-6">
                <h1 className="text-2xl font-bold flex items-center gap-2">
                    <Shield className="h-6 w-6" />
                    Multi-Factor Authentication
                </h1>
                <p className="text-muted-foreground mt-2">
                    Add an extra layer of security to your account
                </p>
            </div>

            {error && (
                <Alert className="mb-4 border-red-200 bg-red-50">
                    <AlertDescription className="text-red-800">{error}</AlertDescription>
                </Alert>
            )}

            {success && (
                <Alert className="mb-4 border-green-200 bg-green-50">
                    <AlertDescription className="text-green-800">{success}</AlertDescription>
                </Alert>
            )}

            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        {mfaEnabled ? (
                            <>
                                <ShieldCheck className="h-5 w-5 text-green-600" />
                                MFA Enabled
                                <Badge variant="secondary" className="bg-green-100 text-green-800">
                                    Active
                                </Badge>
                            </>
                        ) : (
                            <>
                                <Shield className="h-5 w-5 text-gray-600" />
                                MFA Disabled
                                <Badge variant="outline">Inactive</Badge>
                            </>
                        )}
                    </CardTitle>
                    <CardDescription>
                        {mfaEnabled 
                            ? 'Your account is protected with multi-factor authentication'
                            : 'Enable MFA to secure your account with time-based codes'
                        }
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    {!mfaEnabled && !isSetupMode && (
                        <Button onClick={setupMfa} disabled={loading}>
                            {loading ? 'Setting up...' : 'Enable MFA'}
                        </Button>
                    )}

                    {isSetupMode && (
                        <div className="space-y-4">
                            <div>
                                <h3 className="font-semibold mb-2">Step 1: Scan QR Code</h3>
                                <p className="text-sm text-muted-foreground mb-3">
                                    Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)
                                </p>
                                {qrCode && (
                                    <div className="flex justify-center">
                                        <img src={qrCode} alt="MFA QR Code" className="border rounded" />
                                    </div>
                                )}
                            </div>

                            <div>
                                <h3 className="font-semibold mb-2">Step 2: Manual Entry (Optional)</h3>
                                <p className="text-sm text-muted-foreground mb-2">
                                    If you can't scan the QR code, enter this secret manually:
                                </p>
                                <div className="flex items-center gap-2">
                                    <Input
                                        type={showSecret ? 'text' : 'password'}
                                        value={secret}
                                        readOnly
                                        className="font-mono text-sm"
                                    />
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => setShowSecret(!showSecret)}
                                    >
                                        {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </Button>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={() => copyToClipboard(secret)}
                                    >
                                        <Copy className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>

                            <div>
                                <h3 className="font-semibold mb-2">Step 3: Verify</h3>
                                <p className="text-sm text-muted-foreground mb-2">
                                    Enter the 6-digit code from your authenticator app:
                                </p>
                                <div className="flex items-center gap-2">
                                    <Input
                                        type="text"
                                        placeholder="000000"
                                        value={token}
                                        onChange={(e) => setToken(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                        className="font-mono text-center text-lg tracking-widest"
                                        maxLength={6}
                                    />
                                    <Button onClick={verifyAndEnable} disabled={loading || token.length !== 6}>
                                        {loading ? 'Verifying...' : 'Enable MFA'}
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {mfaEnabled && backupCodes.length > 0 && (
                        <div>
                            <h3 className="font-semibold mb-2 text-orange-600">⚠️ Backup Codes</h3>
                            <p className="text-sm text-muted-foreground mb-3">
                                Save these backup codes in a secure location. Each code can only be used once.
                            </p>
                            <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50 rounded border">
                                {backupCodes.map((code, index) => (
                                    <div key={index} className="font-mono text-sm p-2 bg-white rounded border">
                                        {code}
                                    </div>
                                ))}
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                className="mt-2"
                                onClick={() => copyToClipboard(backupCodes.join('\n'))}
                            >
                                <Copy className="h-4 w-4 mr-2" />
                                Copy All Codes
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}