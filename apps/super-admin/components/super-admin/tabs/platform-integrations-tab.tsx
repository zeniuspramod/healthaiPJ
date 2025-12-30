'use client'

import { useState, useEffect } from 'react'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Button,
    Badge,
    Alert,
    AlertDescription,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    Input,
    Label,
    Textarea,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Separator,
    useToast
} from '@healthai/ui'
import {
    Package,
    Plus,
    Mail,
    MessageSquare,
    CreditCard,
    BarChart3,
    Check,
    X,
    Settings,
    Trash2,
    TestTube,
    AlertCircle,
    CheckCircle2,
    Loader2
} from 'lucide-react'
import { useSession } from 'next-auth/react'

interface PlatformIntegration {
    id: string
    name: string
    provider: string
    category: string
    status: 'active' | 'inactive'
    isPrimary: boolean
    healthStatus?: string
    lastHealthCheck?: string
    createdAt: string
}

interface ProviderInfo {
    id: string
    name: string
    description: string
    icon: any
    configFields: {
        name: string
        label: string
        type: 'text' | 'password' | 'email' | 'textarea'
        required: boolean
        placeholder?: string
        description?: string
    }[]
}

const PROVIDERS_BY_CATEGORY: Record<string, ProviderInfo[]> = {
    email: [
        {
            id: 'resend',
            name: 'Resend',
            description: 'Modern email API for developers',
            icon: Mail,
            configFields: [
                { name: 'apiKey', label: 'API Key', type: 'password', required: true, placeholder: 're_xxxxxxxxxxxx' },
                { name: 'fromEmail', label: 'From Email', type: 'email', required: true, placeholder: 'noreply@yourdomain.com' },
                { name: 'fromName', label: 'From Name', type: 'text', required: true, placeholder: 'HealthAI Platform' },
                { name: 'replyToEmail', label: 'Reply-To Email', type: 'email', required: false, placeholder: 'support@yourdomain.com' }
            ]
        },
        {
            id: 'sendgrid',
            name: 'SendGrid',
            description: 'Email delivery and marketing platform',
            icon: Mail,
            configFields: [
                { name: 'apiKey', label: 'API Key', type: 'password', required: true, placeholder: 'SG.xxxxxxxxxxxx' },
                { name: 'fromEmail', label: 'From Email', type: 'email', required: true, placeholder: 'noreply@yourdomain.com' },
                { name: 'fromName', label: 'From Name', type: 'text', required: true, placeholder: 'HealthAI Platform' }
            ]
        },
        {
            id: 'aws-ses',
            name: 'AWS SES',
            description: 'Amazon Simple Email Service',
            icon: Mail,
            configFields: [
                { name: 'accessKeyId', label: 'Access Key ID', type: 'text', required: true },
                { name: 'secretAccessKey', label: 'Secret Access Key', type: 'password', required: true },
                { name: 'region', label: 'Region', type: 'text', required: true, placeholder: 'us-east-1' },
                { name: 'fromEmail', label: 'From Email', type: 'email', required: true },
                { name: 'fromName', label: 'From Name', type: 'text', required: true }
            ]
        }
    ],
    sms: [
        {
            id: 'twilio',
            name: 'Twilio',
            description: 'SMS and voice communication platform',
            icon: MessageSquare,
            configFields: [
                { name: 'accountSid', label: 'Account SID', type: 'text', required: true },
                { name: 'authToken', label: 'Auth Token', type: 'password', required: true },
                { name: 'fromNumber', label: 'From Number', type: 'text', required: true, placeholder: '+1234567890' }
            ]
        },
        {
            id: 'gupshup',
            name: 'Gupshup',
            description: 'Conversational messaging platform',
            icon: MessageSquare,
            configFields: [
                { name: 'apiKey', label: 'API Key', type: 'password', required: true },
                { name: 'appName', label: 'App Name', type: 'text', required: true }
            ]
        }
    ],
    payment: [
        {
            id: 'stripe',
            name: 'Stripe',
            description: 'Payment processing platform',
            icon: CreditCard,
            configFields: [
                { name: 'secretKey', label: 'Secret Key', type: 'password', required: true, placeholder: 'sk_live_xxxx or sk_test_xxxx' },
                { name: 'publishableKey', label: 'Publishable Key', type: 'text', required: true, placeholder: 'pk_live_xxxx or pk_test_xxxx' },
                { name: 'webhookSecret', label: 'Webhook Secret', type: 'password', required: false, placeholder: 'whsec_xxxx' }
            ]
        }
    ],
    analytics: [
        {
            id: 'mixpanel',
            name: 'Mixpanel',
            description: 'Product analytics platform',
            icon: BarChart3,
            configFields: [
                { name: 'projectToken', label: 'Project Token', type: 'password', required: true },
                { name: 'apiSecret', label: 'API Secret', type: 'password', required: false }
            ]
        },
        {
            id: 'google-analytics',
            name: 'Google Analytics',
            description: 'Web analytics service',
            icon: BarChart3,
            configFields: [
                { name: 'measurementId', label: 'Measurement ID', type: 'text', required: true, placeholder: 'G-XXXXXXXXXX' },
                { name: 'apiSecret', label: 'API Secret', type: 'password', required: false }
            ]
        }
    ]
}

export function PlatformIntegrationsTab() {
    const { data: session } = useSession()
    const { toast } = useToast()
    const [integrations, setIntegrations] = useState<PlatformIntegration[]>([])
    const [loading, setLoading] = useState(true)
    const [configDialogOpen, setConfigDialogOpen] = useState(false)
    const [selectedProvider, setSelectedProvider] = useState<ProviderInfo | null>(null)
    const [selectedCategory, setSelectedCategory] = useState<string>('')
    const [configData, setConfigData] = useState<Record<string, string>>({})
    const [testing, setTesting] = useState(false)
    const [saving, setSaving] = useState(false)

    useEffect(() => {
        loadIntegrations()
    }, [])

    const loadIntegrations = async () => {
        try {
            const response = await fetch('/api/platform-integrations')
            if (response.ok) {
                const data = await response.json()
                setIntegrations(data.integrations || [])
            }
        } catch (error) {
            console.error('Failed to load integrations:', error)
        } finally {
            setLoading(false)
        }
    }

    const openConfigDialog = (provider: ProviderInfo, category: string) => {
        setSelectedProvider(provider)
        setSelectedCategory(category)
        setConfigData({})
        setConfigDialogOpen(true)
    }

    const handleSave = async () => {
        if (!selectedProvider || !session?.user?.id) return

        setSaving(true)
        try {
            const response = await fetch('/api/platform-integrations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: selectedProvider.id,
                    category: selectedCategory,
                    config: configData,
                    createdBy: session.user.id
                })
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Integration configured successfully'
                })
                setConfigDialogOpen(false)
                loadIntegrations()
            } else {
                const error = await response.json()
                toast({
                    title: 'Error',
                    description: error.error || 'Failed to configure integration',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to configure integration',
                variant: 'destructive'
            })
        } finally {
            setSaving(false)
        }
    }

    const handleTest = async (integrationId: string) => {
        setTesting(true)
        try {
            const response = await fetch(`/api/platform-integrations/${integrationId}/test`, {
                method: 'POST'
            })

            const result = await response.json()
            if (result.success) {
                toast({
                    title: 'Success',
                    description: 'Connection test successful!'
                })
            } else {
                toast({
                    title: 'Error',
                    description: result.error || 'Connection test failed',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to test connection',
                variant: 'destructive'
            })
        } finally {
            setTesting(false)
        }
    }

    const handleToggleStatus = async (integrationId: string, currentStatus: string) => {
        const newStatus = currentStatus === 'active' ? 'inactive' : 'active'
        try {
            const response = await fetch(`/api/platform-integrations/${integrationId}/status`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus })
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: `Integration ${newStatus === 'active' ? 'activated' : 'deactivated'}`
                })
                loadIntegrations()
            } else {
                toast({
                    title: 'Error',
                    description: 'Failed to update status',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to update status',
                variant: 'destructive'
            })
        }
    }

    const getIntegrationsByCategory = (category: string) => {
        return integrations.filter(i => i.category === category)
    }

    const renderCategorySection = (category: string, title: string, description: string, icon: any) => {
        const Icon = icon
        const categoryIntegrations = getIntegrationsByCategory(category)
        const providers = PROVIDERS_BY_CATEGORY[category] || []

        return (
            <Card key={category}>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                <Icon className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <CardTitle>{title}</CardTitle>
                                <CardDescription>{description}</CardDescription>
                            </div>
                        </div>
                        <Badge variant="outline">
                            {categoryIntegrations.length} configured
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    {/* Configured Integrations */}
                    {categoryIntegrations.length > 0 && (
                        <div className="space-y-2">
                            <h4 className="text-sm font-medium">Configured Providers</h4>
                            {categoryIntegrations.map(integration => (
                                <div key={integration.id} className="flex items-center justify-between p-3 border rounded-lg">
                                    <div className="flex items-center gap-3">
                                        <div className="flex flex-col">
                                            <span className="font-medium">{integration.name}</span>
                                            <span className="text-xs text-muted-foreground">
                                                {integration.provider}
                                            </span>
                                        </div>
                                        {integration.isPrimary && (
                                            <Badge variant="default" className="text-xs">Primary</Badge>
                                        )}
                                        <Badge variant={integration.status === 'active' ? 'default' : 'secondary'} className="text-xs">
                                            {integration.status}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleTest(integration.id)}
                                            disabled={testing}
                                        >
                                            <TestTube className="h-4 w-4 mr-1" />
                                            Test
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant={integration.status === 'active' ? 'outline' : 'default'}
                                            onClick={() => handleToggleStatus(integration.id, integration.status)}
                                        >
                                            {integration.status === 'active' ? 'Deactivate' : 'Activate'}
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Available Providers */}
                    <div className="space-y-2">
                        <h4 className="text-sm font-medium">Available Providers</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {providers.map(provider => {
                                const ProviderIcon = provider.icon
                                const isConfigured = categoryIntegrations.some(i => i.provider === provider.id)

                                return (
                                    <div key={provider.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors">
                                        <div className="flex items-center gap-3">
                                            <ProviderIcon className="h-5 w-5 text-muted-foreground" />
                                            <div>
                                                <div className="font-medium">{provider.name}</div>
                                                <div className="text-xs text-muted-foreground">{provider.description}</div>
                                            </div>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant={isConfigured ? "outline" : "default"}
                                            onClick={() => openConfigDialog(provider, category)}
                                        >
                                            <Plus className="h-4 w-4 mr-1" />
                                            {isConfigured ? 'Add Another' : 'Configure'}
                                        </Button>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Header */}
            <div>
                <h3 className="text-lg font-semibold">Platform Integrations</h3>
                <p className="text-sm text-muted-foreground">
                    Configure integrations used by the platform for system notifications, billing, and analytics
                </p>
            </div>

            {/* Categories */}
            <div className="space-y-4">
                {renderCategorySection('email', 'Email', 'Send platform notifications and alerts', Mail)}
                {renderCategorySection('sms', 'SMS', 'Send critical alerts and 2FA codes', MessageSquare)}
                {renderCategorySection('payment', 'Payment', 'Process subscription payments from tenants', CreditCard)}
                {renderCategorySection('analytics', 'Analytics', 'Track platform usage and metrics', BarChart3)}
            </div>

            {/* Configuration Dialog */}
            <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Configure {selectedProvider?.name}</DialogTitle>
                        <DialogDescription>
                            {selectedProvider?.description}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        {selectedProvider?.configFields.map(field => (
                            <div key={field.name} className="space-y-2">
                                <Label htmlFor={field.name}>
                                    {field.label}
                                    {field.required && <span className="text-destructive ml-1">*</span>}
                                </Label>
                                {field.type === 'textarea' ? (
                                    <Textarea
                                        id={field.name}
                                        placeholder={field.placeholder}
                                        value={configData[field.name] || ''}
                                        onChange={(e) => setConfigData({ ...configData, [field.name]: e.target.value })}
                                    />
                                ) : (
                                    <Input
                                        id={field.name}
                                        type={field.type}
                                        placeholder={field.placeholder}
                                        value={configData[field.name] || ''}
                                        onChange={(e) => setConfigData({ ...configData, [field.name]: e.target.value })}
                                    />
                                )}
                                {field.description && (
                                    <p className="text-xs text-muted-foreground">{field.description}</p>
                                )}
                            </div>
                        ))}
                    </div>

                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSave} disabled={saving}>
                            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                            Save Configuration
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
