'use client'

import React, { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { 
  Mail, 
  Send, 
  CheckCircle, 
  XCircle, 
  AlertTriangle, 
  Eye, 
  EyeOff,
  TestTube,
  Settings,
  Loader2,
  RefreshCw,
  Clock,
  AlertCircle
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import { format } from 'date-fns'

interface EmailConfig {
  id?: string
  provider: string
  apiKey: string
  fromEmail: string
  fromName: string
  replyToEmail?: string
  emailSendingEnabled: boolean
  isActive: boolean
  lastTestedAt?: string
  lastTestResult?: {
    success: boolean
    message: string
    timestamp: string
  }
}

interface TestResult {
  success: boolean
  message: string
  details?: string
}

interface ConfigurationStatus {
  configured: boolean
  complete: boolean
  tested: boolean
  sendingEnabled: boolean
  lastTestSuccess?: boolean
  lastTestDate?: Date
  missingFields?: string[]
  errorDetails?: string
}

export function EmailConfigurationTab() {
  const [config, setConfig] = useState<EmailConfig>({
    provider: 'resend',
    apiKey: '',
    fromEmail: '',
    fromName: '',
    replyToEmail: '',
    emailSendingEnabled: true,
    isActive: true
  })
  const [originalConfig, setOriginalConfig] = useState<EmailConfig | null>(null)
  const [showApiKey, setShowApiKey] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [sendingTest, setSendingTest] = useState(false)
  const [testEmail, setTestEmail] = useState('')
  const [connectionStatus, setConnectionStatus] = useState<TestResult | null>(null)
  const [configurationStatus, setConfigurationStatus] = useState<ConfigurationStatus | null>(null)
  const [refreshingStatus, setRefreshingStatus] = useState(false)
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [lastStatusUpdate, setLastStatusUpdate] = useState<Date | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const { toast } = useToast()

  useEffect(() => {
    fetchEmailConfig()
  }, [])

  useEffect(() => {
    if (originalConfig) {
      const hasChanges = JSON.stringify(config) !== JSON.stringify(originalConfig)
      setHasUnsavedChanges(hasChanges)
    }
  }, [config, originalConfig])

  const fetchEmailConfig = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/settings/email-config')
      
      if (response.ok) {
        const data = await response.json()
        if (data) {
          setConfig(data)
          setOriginalConfig(data)
          // Fetch status after loading config
          await fetchConfigurationStatus()
        }
      } else if (response.status !== 404) {
        toast({
          title: 'Error',
          description: 'Failed to fetch email configuration',
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to fetch email configuration',
        variant: 'destructive'
      })
    } finally {
      setLoading(false)
    }
  }

  const fetchConfigurationStatus = async () => {
    try {
      const response = await fetch('/api/settings/email-config/status')
      if (response.ok) {
        const status = await response.json()
        setConfigurationStatus(status)
        setLastStatusUpdate(new Date())
      }
    } catch (error) {
      console.error('Failed to fetch configuration status:', error)
    }
  }

  const refreshStatus = async () => {
    try {
      setRefreshingStatus(true)
      await fetchConfigurationStatus()
      toast({
        title: 'Status Refreshed',
        description: 'Configuration status has been updated'
      })
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to refresh status',
        variant: 'destructive'
      })
    } finally {
      setRefreshingStatus(false)
    }
  }

  const validateForm = (): string[] => {
    const errors: string[] = []
    
    if (!config.apiKey?.trim()) {
      errors.push('API Key is required')
    }
    
    if (!config.fromEmail?.trim()) {
      errors.push('From Email is required')
    } else {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(config.fromEmail)) {
        errors.push('From Email must be a valid email address')
      }
    }
    
    if (!config.fromName?.trim()) {
      errors.push('From Name is required')
    }
    
    if (config.replyToEmail?.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(config.replyToEmail)) {
        errors.push('Reply-To Email must be a valid email address')
      }
    }
    
    return errors
  }

  const handleSaveConfig = async () => {
    try {
      setSaving(true)
      setSaveError(null)
      
      // Validate form before saving
      const errors = validateForm()
      if (errors.length > 0) {
        setValidationErrors(errors)
        toast({
          title: 'Validation Error',
          description: `Please fix the following errors: ${errors.join(', ')}`,
          variant: 'destructive'
        })
        return
      }
      
      setValidationErrors([])
      
      const response = await fetch('/api/settings/email-config', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(config)
      })

      if (response.ok) {
        const result = await response.json()
        
        // Handle enhanced response format
        if (result.success !== undefined) {
          if (result.success) {
            setConfig(result.config || result)
            setOriginalConfig(result.config || result)
            setHasUnsavedChanges(false)
            
            // Immediately refresh status after successful save
            await fetchConfigurationStatus()
            
            toast({
              title: 'Success',
              description: 'Email configuration saved successfully',
              duration: 5000
            })
            
            // Auto-test the connection after saving
            if (result.config?.fromEmail) {
              setTimeout(() => {
                handleTestConnection()
              }, 1000)
            }
          } else {
            setSaveError(result.error || 'Failed to save configuration')
            toast({
              title: 'Save Failed',
              description: result.error || 'Failed to save email configuration',
              variant: 'destructive',
              duration: 8000
            })
          }
        } else {
          // Legacy response format
          setConfig(result)
          setOriginalConfig(result)
          setHasUnsavedChanges(false)
          
          await fetchConfigurationStatus()
          
          toast({
            title: 'Success',
            description: 'Email configuration saved successfully'
          })
          
          if (result.apiKey && result.fromEmail) {
            handleTestConnection()
          }
        }
      } else {
        const error = await response.json().catch(() => ({ message: 'Unknown error' }))
        const errorMessage = error.message || error.error || 'Failed to save email configuration'
        setSaveError(errorMessage)
        
        toast({
          title: 'Save Failed',
          description: errorMessage,
          variant: 'destructive',
          duration: 8000
        })
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Network error occurred'
      setSaveError(errorMessage)
      
      toast({
        title: 'Save Failed',
        description: 'Failed to save email configuration. Please check your connection and try again.',
        variant: 'destructive',
        duration: 8000
      })
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    try {
      setTesting(true)
      setConnectionStatus(null)
      
      const response = await fetch('/api/settings/email-config/test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          apiKey: config.apiKey,
          fromEmail: config.fromEmail,
          fromName: config.fromName
        })
      })

      const result = await response.json()
      setConnectionStatus(result)
      
      if (result.success) {
        // Refresh status after successful test
        await fetchConfigurationStatus()
        toast({
          title: 'Connection Successful',
          description: 'Email provider connection is working correctly'
        })
      } else {
        toast({
          title: 'Connection Failed',
          description: result.message,
          variant: 'destructive'
        })
      }
    } catch (error) {
      const errorResult = {
        success: false,
        message: 'Failed to test connection'
      }
      setConnectionStatus(errorResult)
      toast({
        title: 'Error',
        description: 'Failed to test email connection',
        variant: 'destructive'
      })
    } finally {
      setTesting(false)
    }
  }

  const handleSendTestEmail = async () => {
    if (!testEmail) {
      toast({
        title: 'Validation Error',
        description: 'Please enter an email address for the test',
        variant: 'destructive'
      })
      return
    }

    try {
      setSendingTest(true)
      
      const response = await fetch('/api/settings/email-config/send-test', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          to: testEmail
        })
      })

      const result = await response.json()
      
      if (result.success) {
        toast({
          title: 'Test Email Sent',
          description: `Test email sent successfully to ${testEmail}`
        })
        setTestEmail('')
      } else {
        toast({
          title: 'Failed to Send',
          description: result.message,
          variant: 'destructive'
        })
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send test email',
        variant: 'destructive'
      })
    } finally {
      setSendingTest(false)
    }
  }

  const isFormValid = () => {
    return (config.apiKey || '').trim() !== '' && 
           (config.fromEmail || '').trim() !== '' && 
           (config.fromName || '').trim() !== ''
  }

  const getStatusBadge = () => {
    // Use configuration status if available, fallback to legacy logic
    if (configurationStatus) {
      if (!configurationStatus.configured) {
        return (
          <Badge variant="secondary" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            Not Configured
          </Badge>
        )
      }
      
      if (!configurationStatus.complete) {
        return (
          <Badge variant="outline" className="flex items-center gap-1">
            <AlertCircle className="h-3 w-3" />
            Incomplete
          </Badge>
        )
      }
      
      if (configurationStatus.tested && configurationStatus.lastTestSuccess) {
        return (
          <Badge variant="default" className="bg-green-600 flex items-center gap-1">
            <CheckCircle className="h-3 w-3" />
            Connected
          </Badge>
        )
      }
      
      if (configurationStatus.tested && configurationStatus.lastTestSuccess === false) {
        return (
          <Badge variant="destructive" className="flex items-center gap-1">
            <XCircle className="h-3 w-3" />
            Test Failed
          </Badge>
        )
      }
      
      return (
        <Badge variant="outline" className="flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Not Tested
        </Badge>
      )
    }
    
    // Legacy fallback logic
    if (!config.apiKey || !config.fromEmail) {
      return <Badge variant="secondary">Not Configured</Badge>
    }
    
    if (connectionStatus === null) {
      return <Badge variant="outline">Unknown</Badge>
    }
    
    return connectionStatus.success ? (
      <Badge variant="default" className="bg-green-600">
        <CheckCircle className="h-3 w-3 mr-1" />
        Connected
      </Badge>
    ) : (
      <Badge variant="destructive">
        <XCircle className="h-3 w-3 mr-1" />
        Connection Failed
      </Badge>
    )
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            Email Configuration
          </CardTitle>
          <CardDescription>
            Loading email provider settings...
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Configuration Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email Provider Configuration
              </CardTitle>
              <CardDescription>
                Configure Resend email provider for system notifications
              </CardDescription>
            </div>
            <div className="flex items-center gap-2">
              {getStatusBadge()}
              <Button
                variant="ghost"
                size="sm"
                onClick={refreshStatus}
                disabled={refreshingStatus}
                className="h-8 w-8 p-0"
                title="Refresh status"
              >
                {refreshingStatus ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Provider Selection */}
          <div className="space-y-2">
            <Label>Email Provider</Label>
            <div className="flex items-center gap-2">
              <Badge variant="outline">Resend</Badge>
              <span className="text-sm text-muted-foreground">
                Currently supported provider
              </span>
            </div>
          </div>

          {/* API Key */}
          <div className="space-y-2">
            <Label htmlFor="apiKey">API Key</Label>
            <div className="relative">
              <Input
                id="apiKey"
                type={showApiKey ? 'text' : 'password'}
                value={config.apiKey}
                onChange={(e) => {
                  setConfig(prev => ({ ...prev, apiKey: e.target.value }))
                  setSaveError(null) // Clear save error on input change
                }}
                placeholder="Enter your Resend API key"
                className={`pr-10 ${validationErrors.some(e => e.includes('API Key')) ? 'border-red-500' : ''}`}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                onClick={() => setShowApiKey(!showApiKey)}
              >
                {showApiKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-sm text-muted-foreground">
              Get your API key from the Resend dashboard
            </p>
            {validationErrors.some(e => e.includes('API Key')) && (
              <p className="text-sm text-red-600">
                {validationErrors.find(e => e.includes('API Key'))}
              </p>
            )}
          </div>

          {/* From Email */}
          <div className="space-y-2">
            <Label htmlFor="fromEmail">From Email Address</Label>
            <Input
              id="fromEmail"
              type="email"
              value={config.fromEmail}
              onChange={(e) => {
                setConfig(prev => ({ ...prev, fromEmail: e.target.value }))
                setSaveError(null)
              }}
              placeholder="noreply@yourdomain.com"
              className={validationErrors.some(e => e.includes('From Email')) ? 'border-red-500' : ''}
            />
            <p className="text-sm text-muted-foreground">
              Must be a verified domain in your Resend account
            </p>
            {validationErrors.some(e => e.includes('From Email')) && (
              <p className="text-sm text-red-600">
                {validationErrors.find(e => e.includes('From Email'))}
              </p>
            )}
          </div>

          {/* From Name */}
          <div className="space-y-2">
            <Label htmlFor="fromName">From Name</Label>
            <Input
              id="fromName"
              value={config.fromName}
              onChange={(e) => {
                setConfig(prev => ({ ...prev, fromName: e.target.value }))
                setSaveError(null)
              }}
              placeholder="Super Admin Portal"
              className={validationErrors.some(e => e.includes('From Name')) ? 'border-red-500' : ''}
            />
            {validationErrors.some(e => e.includes('From Name')) && (
              <p className="text-sm text-red-600">
                {validationErrors.find(e => e.includes('From Name'))}
              </p>
            )}
          </div>

          {/* Reply-To Email */}
          <div className="space-y-2">
            <Label htmlFor="replyToEmail">Reply-To Email (Optional)</Label>
            <Input
              id="replyToEmail"
              type="email"
              value={config.replyToEmail || ''}
              onChange={(e) => {
                setConfig(prev => ({ ...prev, replyToEmail: e.target.value }))
                setSaveError(null)
              }}
              placeholder="support@yourdomain.com"
              className={validationErrors.some(e => e.includes('Reply-To Email')) ? 'border-red-500' : ''}
            />
            {validationErrors.some(e => e.includes('Reply-To Email')) && (
              <p className="text-sm text-red-600">
                {validationErrors.find(e => e.includes('Reply-To Email'))}
              </p>
            )}
          </div>

          {/* Save Error Display */}
          {saveError && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-600 mt-0.5 flex-shrink-0" />
                <div className="space-y-1">
                  <p className="font-medium text-red-900">Save Failed</p>
                  <p className="text-sm text-red-800">{saveError}</p>
                  <p className="text-xs text-red-700">
                    Your changes have been preserved. Please fix the issue and try saving again.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Email Sending Toggle */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Settings className="h-4 w-4" />
                <span className="font-medium">Email Sending</span>
              </div>
              <p className="text-sm text-muted-foreground">
                When enabled, passwords and notifications are sent via email. 
                When disabled, passwords are displayed directly to administrators.
              </p>
            </div>
            <Switch
              checked={config.emailSendingEnabled}
              onCheckedChange={(checked) => {
                setConfig(prev => ({ ...prev, emailSendingEnabled: checked }))
                setSaveError(null)
              }}
            />
          </div>

          {/* Connection Status */}
          {connectionStatus && (
            <div className={`p-4 border rounded-lg ${
              connectionStatus.success 
                ? 'bg-green-50 border-green-200' 
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start gap-3">
                {connectionStatus.success ? (
                  <CheckCircle className="h-5 w-5 text-green-600 mt-0.5" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600 mt-0.5" />
                )}
                <div className="space-y-1">
                  <p className={`font-medium ${
                    connectionStatus.success ? 'text-green-900' : 'text-red-900'
                  }`}>
                    {connectionStatus.success ? 'Connection Successful' : 'Connection Failed'}
                  </p>
                  <p className={`text-sm ${
                    connectionStatus.success ? 'text-green-800' : 'text-red-800'
                  }`}>
                    {connectionStatus.message}
                  </p>
                  {connectionStatus.details && (
                    <p className="text-xs text-muted-foreground">
                      {connectionStatus.details}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Enhanced Status Information */}
          {configurationStatus && (
            <div className="space-y-3 p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center justify-between">
                <h4 className="font-medium">Configuration Status</h4>
                {lastStatusUpdate && (
                  <span className="text-xs text-muted-foreground">
                    Updated: {format(lastStatusUpdate, 'HH:mm:ss')}
                  </span>
                )}
              </div>
              
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="flex items-center gap-2">
                  {configurationStatus.configured ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>Configured: {configurationStatus.configured ? 'Yes' : 'No'}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  {configurationStatus.complete ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>Complete: {configurationStatus.complete ? 'Yes' : 'No'}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  {configurationStatus.tested ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <Clock className="h-4 w-4 text-yellow-500" />
                  )}
                  <span>Tested: {configurationStatus.tested ? 'Yes' : 'No'}</span>
                </div>
                
                <div className="flex items-center gap-2">
                  {configurationStatus.sendingEnabled ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span>Sending: {configurationStatus.sendingEnabled ? 'Enabled' : 'Disabled'}</span>
                </div>
              </div>
              
              {configurationStatus.lastTestDate && (
                <div className="text-xs text-muted-foreground">
                  Last tested: {format(new Date(configurationStatus.lastTestDate), 'MMM dd, yyyy HH:mm:ss')}
                  {configurationStatus.lastTestSuccess !== undefined && (
                    <span className={`ml-2 ${configurationStatus.lastTestSuccess ? 'text-green-600' : 'text-red-600'}`}>
                      ({configurationStatus.lastTestSuccess ? 'Success' : 'Failed'})
                    </span>
                  )}
                </div>
              )}
              
              {configurationStatus.missingFields && configurationStatus.missingFields.length > 0 && (
                <div className="text-xs text-red-600">
                  Missing fields: {configurationStatus.missingFields.join(', ')}
                </div>
              )}
              
              {configurationStatus.errorDetails && (
                <div className="text-xs text-red-600">
                  Error: {configurationStatus.errorDetails}
                </div>
              )}
            </div>
          )}
          
          {/* Legacy Last Test Information */}
          {!configurationStatus && config.lastTestedAt && (
            <div className="text-sm text-muted-foreground">
              Last tested: {format(new Date(config.lastTestedAt), 'MMM dd, yyyy HH:mm')}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={handleTestConnection}
              disabled={!config.apiKey || !config.fromEmail || testing}
            >
              {testing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Testing...
                </>
              ) : (
                <>
                  <TestTube className="h-4 w-4 mr-2" />
                  Test Connection
                </>
              )}
            </Button>
            
            <div className="flex gap-2">
              {(hasUnsavedChanges || saveError) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setConfig(originalConfig || {
                      provider: 'resend',
                      apiKey: '',
                      fromEmail: '',
                      fromName: '',
                      replyToEmail: '',
                      emailSendingEnabled: true,
                      isActive: true
                    })
                    setSaveError(null)
                    setValidationErrors([])
                  }}
                >
                  Reset Changes
                </Button>
              )}
              <Button
                onClick={handleSaveConfig}
                disabled={saving || (!hasUnsavedChanges && !saveError)}
                className={`${
                  saveError 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-[#FF6B35] hover:bg-[#FF6B35]/90'
                }`}
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Saving Configuration...
                  </>
                ) : saveError ? (
                  <>
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Retry Save
                  </>
                ) : (
                  <>
                    <Settings className="h-4 w-4 mr-2" />
                    Save Configuration
                  </>
                )}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Test Email Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Send className="h-5 w-5" />
            Send Test Email
          </CardTitle>
          <CardDescription>
            Send a test email to verify your configuration is working
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <div className="flex-1">
              <Input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                placeholder="Enter email address to test"
              />
            </div>
            <Button
              onClick={handleSendTestEmail}
              disabled={!testEmail || !config.apiKey || !config.fromEmail || sendingTest}
              className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
            >
              {sendingTest ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  Send Test
                </>
              )}
            </Button>
          </div>
          
          {(!config.apiKey || !config.fromEmail) && (
            <div className="flex items-start gap-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
              <AlertTriangle className="h-4 w-4 text-yellow-600 mt-0.5" />
              <p className="text-sm text-yellow-800">
                Please configure and save your email settings before sending test emails.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Configuration Status Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5" />
            Configuration Status
          </CardTitle>
          <CardDescription>
            Current email configuration status and impact
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {config.emailSendingEnabled ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-medium">Email Sending</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {config.emailSendingEnabled 
                    ? 'Passwords and notifications will be sent via email'
                    : 'Passwords will be displayed directly to administrators'
                  }
                </p>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {config.apiKey && config.fromEmail ? (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  ) : (
                    <XCircle className="h-4 w-4 text-red-500" />
                  )}
                  <span className="font-medium">Provider Configuration</span>
                </div>
                <p className="text-sm text-muted-foreground">
                  {config.apiKey && config.fromEmail
                    ? 'Email provider is configured'
                    : 'Email provider configuration is incomplete'
                  }
                </p>
              </div>
            </div>
            
            {(!config.apiKey || !config.fromEmail) && config.emailSendingEnabled && (
              <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                <div className="space-y-1">
                  <p className="font-medium text-red-900">Configuration Required</p>
                  <p className="text-sm text-red-800">
                    Email sending is enabled but provider configuration is incomplete. 
                    Email-dependent features may not work properly.
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}