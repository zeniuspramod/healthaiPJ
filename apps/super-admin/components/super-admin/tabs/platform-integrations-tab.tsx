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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    Input,
    Label,
    Textarea,
    useToast,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger
} from '@healthai/ui'
import {
    Plus,
    Mail,
    MessageSquare,
    CreditCard,
    BarChart3,
    TestTube,
    Loader2,
    HardDrive,
    Video,
    Bot,
    Shield,
    Info,
    Package,
    Trash2,
    Zap,
    Power,
    Mic
} from 'lucide-react'
import { useIntegrations, IntegrationTemplate } from '@/lib/hooks/use-integrations'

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

interface ConfigField {
    name: string
    label: string
    type: 'text' | 'password' | 'email' | 'textarea'
    required: boolean
    placeholder?: string
    description?: string
}

const CATEGORY_ICONS: Record<string, any> = {
    email: Mail,
    sms: MessageSquare,
    payment: CreditCard,
    analytics: BarChart3,
    storage: HardDrive,
    voice: Mic,
    video: Video,
    llm: Bot,
    insurance: Shield,
    messaging: MessageSquare
}

const CATEGORY_LABELS: Record<string, { title: string, description: string }> = {
    email: { title: 'Email', description: 'Send platform notifications and alerts' },
    sms: { title: 'SMS', description: 'Send critical alerts and 2FA codes' },
    payment: { title: 'Payment', description: 'Process subscription payments from tenants' },
    analytics: { title: 'Analytics', description: 'Track platform usage and metrics' },
    storage: { title: 'Storage', description: 'Manage document and file storage' },
    voice: { title: 'Voice', description: 'Voice agents and telephony' },
    video: { title: 'Video', description: 'Video conferencing and telehealth' },
    llm: { title: 'LLM', description: 'AI and Large Language Model integrations' },
    insurance: { title: 'Insurance', description: 'Insurance eligibility and claims' },
    messaging: { title: 'Messaging', description: 'Chat and messaging platforms' }
}

export function PlatformIntegrationsTab() {
    const { toast } = useToast()
    const { templates, isLoading: templatesLoading } = useIntegrations({ pageSize: 100 })
    const [integrations, setIntegrations] = useState<PlatformIntegration[]>([])
    const [loading, setLoading] = useState(true)
    const [configDialogOpen, setConfigDialogOpen] = useState(false)
    const [selectedTemplate, setSelectedTemplate] = useState<IntegrationTemplate | null>(null)
    const [configFields, setConfigFields] = useState<ConfigField[]>([])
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

    const parseConfigSchema = (schema: any): ConfigField[] => {
        if (!schema) return []

        if (Array.isArray(schema)) {
            return schema.map((field: any) => ({
                name: field.key,
                label: field.label,
                type: field.type === 'secret' ? 'password' :
                    field.type === 'select' ? 'text' :
                        field.type === 'number' ? 'text' :
                            field.type === 'url' ? 'text' : 'text',
                required: field.required,
                placeholder: field.placeholder,
                description: field.description
            }))
        } else {
            return Object.entries(schema).map(([key, config]: [string, any]) => ({
                name: key,
                label: config.label || key,
                type: config.type === 'secret' ? 'password' : 'text',
                required: config.required || false,
                placeholder: config.placeholder || config.helpText || '',
                description: config.helpText || ''
            }))
        }
    }

    const openConfigDialog = (template: IntegrationTemplate) => {
        setSelectedTemplate(template)
        const fields = parseConfigSchema(template.configSchema)
        setConfigFields(fields)
        setConfigData({})
        setConfigDialogOpen(true)
    }

    const handleSave = async () => {
        if (!selectedTemplate) return

        setSaving(true)
        try {
            const response = await fetch('/api/platform-integrations', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    provider: selectedTemplate.provider,
                    category: selectedTemplate.category,
                    config: configData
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

    const handleDelete = async (integrationId: string) => {
        if (!confirm('Are you sure you want to delete this integration? This action cannot be undone.')) {
            return
        }

        try {
            const response = await fetch(`/api/platform-integrations/${integrationId}`, {
                method: 'DELETE'
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Integration deleted successfully'
                })
                loadIntegrations()
            } else {
                toast({
                    title: 'Error',
                    description: 'Failed to delete integration',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete integration',
                variant: 'destructive'
            })
        }
    }

    const renderConfiguredSection = (category: string) => {
        const label = CATEGORY_LABELS[category] || { title: category.charAt(0).toUpperCase() + category.slice(1), description: 'Integrations' }
        const Icon = CATEGORY_ICONS[category] || Package

        const categoryIntegrations = integrations.filter(i => i.category === category)

        if (categoryIntegrations.length === 0) return null

        return (
            <Card key={category}>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                <Icon className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <CardTitle>{label.title}</CardTitle>
                                <CardDescription>{label.description}</CardDescription>
                            </div>
                        </div>
                        <Badge variant="outline">
                            {categoryIntegrations.length} configured
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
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
                                        variant="ghost"
                                        onClick={() => handleTest(integration.id)}
                                        disabled={testing}
                                        title="Test Connection"
                                    >
                                        <Zap className="h-4 w-4 text-orange-500" />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => handleToggleStatus(integration.id, integration.status)}
                                        title={integration.status === 'active' ? 'Deactivate' : 'Activate'}
                                    >
                                        <Power className={`h-4 w-4 ${integration.status === 'active' ? 'text-green-500' : 'text-muted-foreground'}`} />
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="text-destructive hover:text-destructive/90 hover:bg-destructive/10"
                                        onClick={() => handleDelete(integration.id)}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>
        )
    }

    const renderAvailableSection = (category: string) => {
        const label = CATEGORY_LABELS[category] || { title: category.charAt(0).toUpperCase() + category.slice(1), description: 'Integrations' }
        const Icon = CATEGORY_ICONS[category] || Package

        const categoryIntegrations = integrations.filter(i => i.category === category)
        const categoryTemplates = templates.filter(t => t.category === category)

        if (categoryTemplates.length === 0) return null

        return (
            <Card key={category}>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-primary/10 rounded-lg">
                                <Icon className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                                <CardTitle>{label.title}</CardTitle>
                                <CardDescription>{label.description}</CardDescription>
                            </div>
                        </div>
                        <Badge variant="outline">
                            {categoryTemplates.length} available
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {categoryTemplates.map(template => {
                            const isConfigured = categoryIntegrations.some(i => i.provider === template.provider)

                            return (
                                <div key={template.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-accent/50 transition-colors">
                                    <div className="flex items-center gap-3">
                                        <Icon className="h-5 w-5 text-muted-foreground" />
                                        <div>
                                            <div className="font-medium">{template.name}</div>
                                            <div className="text-xs text-muted-foreground line-clamp-1">{template.description}</div>
                                        </div>
                                    </div>
                                    <Button
                                        size="sm"
                                        variant={isConfigured ? "outline" : "default"}
                                        onClick={() => openConfigDialog(template)}
                                    >
                                        <Plus className="h-4 w-4 mr-1" />
                                        {isConfigured ? 'Add Another' : 'Configure'}
                                    </Button>
                                </div>
                            )
                        })}
                    </div>
                </CardContent>
            </Card>
        )
    }

    if (loading || templatesLoading) {
        return (
            <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        )
    }

    // Get unique categories for each tab
    const configuredCategories = Array.from(new Set(integrations.map(i => i.category))).sort()
    const availableCategories = Array.from(new Set(templates.map(t => t.category))).sort()

    return (
        <div className="space-y-6">
            <div>
                <h3 className="text-lg font-semibold">Platform Integrations</h3>
                <p className="text-sm text-muted-foreground">
                    Configure integrations used by the platform for system notifications, billing, and analytics
                </p>
            </div>

            <Tabs defaultValue="available" className="w-full">
                <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
                    <TabsTrigger value="configured">Configured ({integrations.length})</TabsTrigger>
                    <TabsTrigger value="available">Available ({templates.length})</TabsTrigger>
                </TabsList>

                <TabsContent value="configured" className="space-y-4 mt-6">
                    {configuredCategories.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Info className="h-12 w-12 text-muted-foreground mb-4" />
                                <p className="text-muted-foreground text-center">
                                    No configured integrations found.
                                    <br />
                                    Switch to the Available tab to configure new integrations.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        configuredCategories.map(category => renderConfiguredSection(category))
                    )}
                </TabsContent>

                <TabsContent value="available" className="space-y-4 mt-6">
                    {availableCategories.length === 0 ? (
                        <div className="text-center py-12 text-muted-foreground">
                            No integration templates available. Please create templates in the Integrations page first.
                        </div>
                    ) : (
                        availableCategories.map(category => renderAvailableSection(category))
                    )}
                </TabsContent>
            </Tabs>

            <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
                <DialogContent className="max-w-2xl">
                    <DialogHeader>
                        <DialogTitle>Configure {selectedTemplate?.name}</DialogTitle>
                        <DialogDescription>
                            {selectedTemplate?.description}
                        </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-4">
                        {configFields.map(field => (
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
