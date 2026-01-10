"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@healthai/ui"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Alert, AlertDescription } from "@healthai/ui"
import {
    MessageSquare,
    Link2,
    Mail,
    Search,
    Settings,
    Activity,
    AlertCircle,
    CheckCircle2,
    XCircle,
    Clock,
    Loader2,
    Trash2,
    Star,
    Info,
} from "lucide-react"
import { toast } from "sonner"

const categoryIcons = {
    messaging: MessageSquare,
    email: Mail,
    sms: MessageSquare,
    other: Link2,
}

const categoryLabels = {
    messaging: "Messaging",
    email: "Email",
    sms: "SMS",
    other: "Other",
}

export default function IntegrationsPage() {
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedCategory, setSelectedCategory] = useState<string>("all")
    const [configDialogOpen, setConfigDialogOpen] = useState(false)
    const [selectedIntegration, setSelectedIntegration] = useState<any>(null)
    const [addDialogOpen, setAddDialogOpen] = useState(false)
    const [selectedTemplate, setSelectedTemplate] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [loadingConfig, setLoadingConfig] = useState<string | null>(null)
    const [testing, setTesting] = useState<string | null>(null)
    const [integrations, setIntegrations] = useState<any[]>([])
    const [availableIntegrations, setAvailableIntegrations] = useState<any[]>([])
    const [formData, setFormData] = useState<Record<string, any>>({})

    useEffect(() => {
        fetchIntegrations()
    }, [])

    const fetchIntegrations = async () => {
        try {
            setLoading(true)
            const res = await fetch("/api/integrations?includeAvailable=true")
            if (res.ok) {
                const data = await res.json()
                setIntegrations(data.integrations || [])
                setAvailableIntegrations(data.available || [])
            }
        } catch (error) {
            console.error("Failed to load integrations:", error)
            toast.error("Failed to load integrations")
        } finally {
            setLoading(false)
        }
    }

    const handleAddIntegration = async () => {
        if (!selectedTemplate) return

        try {
            const config: Record<string, any> = {}
            selectedTemplate.configFields.forEach((field: any) => {
                if (formData[field.key]) {
                    config[field.key] = formData[field.key]
                }
            })

            const res = await fetch("/api/integrations", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    assignmentId: selectedTemplate.assignmentId,
                    name: formData.name || `${selectedTemplate.templateName} Integration`,
                    config,
                    isPrimary: formData.isPrimary || false,
                    priority: parseInt(formData.priority || "0"),
                }),
            })

            if (!res.ok) {
                const error = await res.json()
                throw new Error(error.error || "Failed to create integration")
            }

            toast.success("Integration added successfully")
            setAddDialogOpen(false)
            setFormData({})
            fetchIntegrations()
        } catch (error: any) {
            console.error(error)
            toast.error(error.message || "Failed to add integration")
        }
    }

    const handleUpdateIntegration = async () => {
        if (!selectedIntegration) return

        try {
            const config: Record<string, any> = {}

            // Build config from form data
            Object.keys(formData).forEach(key => {
                if (key.startsWith('config_')) {
                    const configKey = key.replace('config_', '')
                    if (formData[key] !== undefined && formData[key] !== '') {
                        config[configKey] = formData[key]
                    }
                }
            })

            const res = await fetch(`/api/integrations/${selectedIntegration.id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    name: formData.name,
                    config: Object.keys(config).length > 0 ? config : undefined,
                    status: formData.status,
                    isPrimary: formData.isPrimary,
                    priority: formData.priority,
                }),
            })

            if (!res.ok) throw new Error("Failed to update integration")

            toast.success("Integration updated successfully")
            setConfigDialogOpen(false)
            fetchIntegrations()
        } catch (error) {
            console.error(error)
            toast.error("Failed to update integration")
        }
    }

    const handleDeleteIntegration = async (id: string) => {
        if (!confirm("Are you sure you want to delete this integration?")) return

        try {
            const res = await fetch(`/api/integrations/${id}`, {
                method: "DELETE",
            })

            if (!res.ok) throw new Error("Failed to delete integration")

            toast.success("Integration deleted successfully")
            fetchIntegrations()
        } catch (error) {
            console.error(error)
            toast.error("Failed to delete integration")
        }
    }

    const handleTestConnection = async (id: string) => {
        try {
            setTesting(id)
            const res = await fetch(`/api/integrations/${id}/test`, {
                method: "POST",
            })

            if (!res.ok) throw new Error("Test failed")

            const data = await res.json()

            if (data.result.success) {
                toast.success(`Connection successful! Latency: ${data.result.latency}ms`)
            } else {
                toast.error(data.result.message || "Connection failed")
            }

            fetchIntegrations()
        } catch (error) {
            console.error(error)
            toast.error("Failed to test connection")
        } finally {
            setTesting(null)
        }
    }

    const handleSetPrimary = async (id: string) => {
        try {
            const res = await fetch(`/api/integrations/${id}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ isPrimary: true }),
            })

            if (!res.ok) throw new Error("Failed to set primary")

            toast.success("Set as primary provider")
            fetchIntegrations()
        } catch (error) {
            console.error(error)
            toast.error("Failed to set primary")
        }
    }

    const filteredIntegrations = integrations.filter((integration) => {
        const matchesSearch =
            integration.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            integration.provider.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesCategory = selectedCategory === "all" || integration.category === selectedCategory
        return matchesSearch && matchesCategory
    })

    const filteredAvailable = availableIntegrations.filter((available) => {
        const matchesSearch =
            available.templateName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            available.templateProvider.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesCategory = selectedCategory === "all" || available.templateCategory === selectedCategory
        return matchesSearch && matchesCategory
    })

    const getStatusIcon = (status: string) => {
        switch (status) {
            case "active":
                return <CheckCircle2 className="h-4 w-4 text-green-600" />
            case "inactive":
                return <Clock className="h-4 w-4 text-gray-400" />
            case "error":
                return <XCircle className="h-4 w-4 text-red-600" />
            default:
                return <AlertCircle className="h-4 w-4 text-yellow-600" />
        }
    }

    const stats = {
        total: integrations.length,
        active: integrations.filter((i) => i.status === "active").length,
        inactive: integrations.filter((i) => i.status === "inactive").length,
        errors: integrations.filter((i) => i.status === "error").length,
    }

    return (
        <div className="space-y-6 p-8">
            {/* Header */}
            <div>
                <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Link2 className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-foreground">Integration Hub</h1>
                        <p className="text-muted-foreground mt-1">
                            Manage all your system integrations and external connections
                        </p>
                    </div>
                </div>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Integrations</CardTitle>
                        <Link2 className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.total}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Active</CardTitle>
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">{stats.active}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                        <Clock className="h-4 w-4 text-gray-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-gray-600">{stats.inactive}</div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Errors</CardTitle>
                        <XCircle className="h-4 w-4 text-red-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-red-600">{stats.errors}</div>
                    </CardContent>
                </Card>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search integrations..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        <SelectItem value="messaging">Messaging</SelectItem>
                        <SelectItem value="sms">SMS</SelectItem>
                        <SelectItem value="email">Email</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="configured" className="space-y-4">
                <TabsList>
                    <TabsTrigger value="configured">Configured ({integrations.length})</TabsTrigger>
                    <TabsTrigger value="available">Available ({availableIntegrations.length})</TabsTrigger>
                </TabsList>

                {/* Configured Integrations */}
                <TabsContent value="configured" className="space-y-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : filteredIntegrations.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Info className="h-12 w-12 text-muted-foreground mb-4" />
                                <p className="text-muted-foreground text-center">
                                    No configured integrations found.
                                    <br />
                                    Check the Available tab to configure new integrations.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {filteredIntegrations.map((integration) => {
                                const Icon = categoryIcons[integration.category as keyof typeof categoryIcons] || Link2

                                return (
                                    <Card key={integration.id} className="hover:shadow-md transition-shadow">
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                                        <Icon className="h-5 w-5 text-primary" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-2 flex-wrap">
                                                            <CardTitle className="text-base">{integration.name}</CardTitle>
                                                            {integration.isPrimary && (
                                                                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                                                            )}
                                                        </div>
                                                        <CardDescription className="text-xs">
                                                            {categoryLabels[integration.category as keyof typeof categoryLabels] || integration.category}
                                                        </CardDescription>
                                                    </div>
                                                </div>
                                                {getStatusIcon(integration.status)}
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <div className="flex gap-2 flex-wrap">
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="flex-1 bg-transparent"
                                                    onClick={() => handleTestConnection(integration.id)}
                                                    disabled={testing === integration.id}
                                                >
                                                    {testing === integration.id ? (
                                                        <Loader2 className="h-4 w-4 animate-spin" />
                                                    ) : (
                                                        <Activity className="h-4 w-4 mr-1" />
                                                    )}
                                                    Test
                                                </Button>

                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="flex-1 bg-transparent"
                                                    onClick={async () => {
                                                        setLoadingConfig(integration.id)
                                                        // TEMPORARILY set from list, will update after fetch
                                                        setSelectedIntegration(integration)

                                                        try {
                                                            const res = await fetch(`/api/integrations/${integration.id}`)
                                                            if (res.ok) {
                                                                const data = await res.json()
                                                                // CRITICAL: Update with full details including assignment/template schema
                                                                setSelectedIntegration(data.integration)

                                                                const rawConfig = data.integration?.config
                                                                let decryptedConfig = rawConfig || {}
                                                                if (typeof rawConfig === 'string') {
                                                                    try {
                                                                        decryptedConfig = JSON.parse(rawConfig)
                                                                    } catch (e) {
                                                                        console.error("Failed to parse config JSON", e)
                                                                        decryptedConfig = {}
                                                                    }
                                                                }

                                                                const initialFormData: Record<string, any> = {
                                                                    name: data.integration.name,
                                                                    status: data.integration.status,
                                                                    isPrimary: data.integration.isPrimary,
                                                                    priority: data.integration.priority,
                                                                }

                                                                Object.keys(decryptedConfig).forEach(key => {
                                                                    initialFormData[`config_${key}`] = decryptedConfig[key]
                                                                })

                                                                setFormData(initialFormData)
                                                                setConfigDialogOpen(true)
                                                            }
                                                        } catch (error) {
                                                            toast.error('Failed to load integration details')
                                                        } finally {
                                                            setLoadingConfig(null)
                                                        }
                                                    }}
                                                    disabled={loadingConfig === integration.id}
                                                >
                                                    {loadingConfig === integration.id ? (
                                                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                                                    ) : (
                                                        <Settings className="h-4 w-4 mr-1" />
                                                    )}
                                                    Edit
                                                </Button>

                                                {!integration.isPrimary && (
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleSetPrimary(integration.id)}
                                                    >
                                                        <Star className="h-4 w-4" />
                                                    </Button>
                                                )}
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => handleDeleteIntegration(integration.id)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    )}
                </TabsContent>

                {/* Available Integrations */}
                <TabsContent value="available" className="space-y-4">
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                        </div>
                    ) : filteredAvailable.length === 0 ? (
                        <Card>
                            <CardContent className="flex flex-col items-center justify-center py-12">
                                <Info className="h-12 w-12 text-muted-foreground mb-4" />
                                <p className="text-muted-foreground text-center">
                                    No available integrations to configure.
                                    <br />
                                    Contact your administrator to assign integrations to your organization.
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {filteredAvailable.map((available) => {
                                const Icon = categoryIcons[available.templateCategory as keyof typeof categoryIcons] || Link2

                                return (
                                    <Card key={available.assignmentId} className="hover:shadow-md transition-shadow">
                                        <CardHeader>
                                            <div className="flex items-start justify-between">
                                                <div className="flex items-center gap-3">
                                                    <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center">
                                                        <Icon className="h-5 w-5 text-primary" />
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <CardTitle className="text-base">{available.templateName}</CardTitle>
                                                        <CardDescription className="text-xs">
                                                            {categoryLabels[available.templateCategory as keyof typeof categoryLabels] || available.templateCategory}
                                                        </CardDescription>
                                                    </div>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            <p className="text-sm text-muted-foreground">
                                                {available.templateDescription}
                                            </p>
                                            <Button
                                                className="w-full"
                                                onClick={() => {
                                                    setSelectedTemplate(available)
                                                    setFormData({})
                                                    setAddDialogOpen(true)
                                                }}
                                            >
                                                Configure
                                            </Button>
                                        </CardContent>
                                    </Card>
                                )
                            })}
                        </div>
                    )}
                </TabsContent>
            </Tabs>

            {/* Add Integration Dialog */}
            <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Configure {selectedTemplate?.templateName}</DialogTitle>
                        <DialogDescription>
                            Set up your integration by providing the required configuration details.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="name">Integration Name</Label>
                            <Input
                                id="name"
                                value={formData.name || ''}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder={`${selectedTemplate?.templateName} Integration`}
                            />
                        </div>
                        {selectedTemplate?.configFields?.map((field: any) => (
                            <div key={field.key}>
                                <Label htmlFor={field.key}>
                                    {field.label}
                                    {field.required && <span className="text-red-500">*</span>}
                                </Label>
                                <Input
                                    id={field.key}
                                    type={field.type === 'password' ? 'password' : 'text'}
                                    value={formData[field.key] || ''}
                                    onChange={(e) => setFormData({ ...formData, [field.key]: e.target.value })}
                                    placeholder={field.placeholder}
                                    required={field.required}
                                />
                                {field.description && (
                                    <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
                                )}
                            </div>
                        ))}
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setAddDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleAddIntegration}>
                            Add Integration
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Edit Integration Dialog */}
            <Dialog open={configDialogOpen} onOpenChange={setConfigDialogOpen}>
                <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit {selectedIntegration?.name}</DialogTitle>
                        <DialogDescription>
                            Update your integration configuration.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <Label htmlFor="edit-name">Integration Name</Label>
                            <Input
                                id="edit-name"
                                value={formData.name || ''}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            />
                        </div>
                        <div>
                            <Label htmlFor="status">Status</Label>
                            <Select
                                value={formData.status || 'active'}
                                onValueChange={(value) => setFormData({ ...formData, status: value })}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Active</SelectItem>
                                    <SelectItem value="inactive">Inactive</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Dynamic Config Fields based on Template Schema */}
                        {(() => {
                            // Extract schema safely
                            let configFields = selectedIntegration?.assignment?.template?.configSchema;

                            // Normalize schema if needed (reuse logic from API or simplify)
                            if (configFields && !Array.isArray(configFields) && typeof configFields === 'object') {
                                const schema = configFields;
                                if (schema.properties) {
                                    configFields = Object.keys(schema.properties).map(key => ({
                                        key,
                                        label: schema.properties[key].title || key,
                                        type: schema.properties[key].format === 'password' || key.toLowerCase().includes('key') ? 'password' : 'text',
                                        description: schema.properties[key].description
                                    }));
                                } else {
                                    configFields = Object.entries(schema).map(([key, val]: [string, any]) => ({
                                        key,
                                        label: val.label || key,
                                        type: val.type === 'secret' ? 'password' : 'text',
                                        description: val.description
                                    }));
                                }
                            }

                            if (Array.isArray(configFields)) {
                                return configFields.map((field: any) => {
                                    const formKey = `config_${field.key}`;
                                    return (
                                        <div key={field.key}>
                                            <Label htmlFor={formKey}>{field.label}</Label>
                                            <Input
                                                id={formKey}
                                                type={field.type === 'password' ? 'password' : 'text'}
                                                value={formData[formKey] || ''}
                                                onChange={(e) => setFormData({ ...formData, [formKey]: e.target.value })}
                                                placeholder={field.type === 'password' ? "Leave blank to keep current value" : ""}
                                            />
                                            {field.description && (
                                                <p className="text-xs text-muted-foreground mt-1">{field.description}</p>
                                            )}
                                        </div>
                                    )
                                })
                            }

                            // Fallback if schema is missing (display warning instead of 318 fields)
                            return (
                                <Alert variant="destructive">
                                    <AlertCircle className="h-4 w-4" />
                                    <AlertDescription>
                                        Configuration schema not found. Cannot edit specific fields.
                                    </AlertDescription>
                                </Alert>
                            )
                        })()}

                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfigDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleUpdateIntegration}>
                            Save Changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
