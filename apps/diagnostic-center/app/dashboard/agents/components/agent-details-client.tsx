'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
    Card,
    CardContent,
    CardHeader,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Input,
    Label,
    Textarea,
    Button,
    Badge,
    Switch
} from '@healthai/ui'
import { useToast } from '@healthai/ui'
import { ArrowLeft, Save, Trash2 } from 'lucide-react'
import { TestTab } from './test-tab'
import { HandoffTable } from './handoff-table'

type Agent = {
    id?: string
    name: string
    slug: string
    description?: string
    agentType: 'master' | 'specialized' | 'outbound'
    channels: string[]
    systemPrompt: string
    voiceConfig?: any
    chatConfig?: any
    whatsappConfig?: any
    llmConfig?: any
    allowedTools?: string[]
    isRouter?: boolean
    routingRules?: any
    maxTurns?: number
    fallbackMessage?: string
    priority?: number
    isActive?: boolean
}

const DEEPGRAM_VOICES = [
    { value: 'aura-asteria-en', label: 'Asteria (US English - Female)' },
    { value: 'aura-luna-en', label: 'Luna (US English - Female)' },
    { value: 'aura-stella-en', label: 'Stella (US English - Female)' },
    { value: 'aura-athena-en', label: 'Athena (UK English - Female)' },
    { value: 'aura-hera-en', label: 'Hera (US English - Female)' },
    { value: 'aura-orion-en', label: 'Orion (US English - Male)' },
    { value: 'aura-arcas-en', label: 'Arcas (US English - Male)' },
    { value: 'aura-perseus-en', label: 'Perseus (US English - Male)' },
    { value: 'aura-angus-en', label: 'Angus (Irish English - Male)' },
    { value: 'aura-orpheus-en', label: 'Orpheus (US English - Male)' },
    { value: 'aura-helios-en', label: 'Helios (UK English - Male)' },
    { value: 'aura-zeus-en', label: 'Zeus (US English - Male)' }
]

export function AgentDetailsClient({
    agent,
    tenantId
}: {
    agent: any | null
    tenantId: string
}) {
    const router = useRouter()
    const { toast } = useToast()
    const [loading, setLoading] = useState(false)

    const [formData, setFormData] = useState<Agent>({
        name: '',
        slug: '',
        description: '',
        agentType: 'specialized',
        channels: [],
        systemPrompt: '',
        voiceConfig: { voiceId: 'aura-asteria-en' },
        chatConfig: {},
        whatsappConfig: {},
        llmConfig: null,
        allowedTools: [],
        isRouter: false,
        maxTurns: 50,
        fallbackMessage: '',
        priority: 0,
        isActive: true
    })

    // Load agent data
    useEffect(() => {
        if (agent) {
            setFormData({
                ...agent,
                voiceConfig: {
                    voiceId: agent.voiceConfig?.voiceId || 'aura-asteria-en',
                    greeting: agent.voiceConfig?.greeting || '',
                    ...agent.voiceConfig
                },
                chatConfig: agent.chatConfig || {},
                whatsappConfig: agent.whatsappConfig || {},
                llmConfig: agent.llmConfig || null,
                allowedTools: agent.allowedTools || [],
                isRouter: agent.isRouter || false,
                routingRules: agent.routingRules || null
            })
        }
    }, [agent])

    // Auto-generate slug from name
    const handleNameChange = (name: string) => {
        setFormData({
            ...formData,
            name,
            slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        })
    }

    // Handle channel toggle
    const toggleChannel = (channel: string) => {
        const channels = formData.channels.includes(channel)
            ? formData.channels.filter(c => c !== channel)
            : [...formData.channels, channel]
        setFormData({ ...formData, channels })
    }

    // Handle save
    const handleSave = async () => {
        try {
            setLoading(true)

            // Validation
            if (!formData.name || !formData.slug || !formData.systemPrompt) {
                toast({
                    title: 'Validation Error',
                    description: 'Name, slug, and system prompt are required',
                    variant: 'destructive'
                })
                return
            }

            if (formData.channels.length === 0) {
                toast({
                    title: 'Validation Error',
                    description: 'At least one channel is required',
                    variant: 'destructive'
                })
                return
            }

            const url = agent ? `/api/agents/${agent.id}` : '/api/agents'
            const method = agent ? 'PATCH' : 'POST'

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            const data = await response.json()

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: `Agent ${agent ? 'updated' : 'created'} successfully`
                })

                // Navigate to agent details page if creating new
                if (!agent && data.agent?.id) {
                    router.push(`/dashboard/agents/${data.agent.id}`)
                } else {
                    router.refresh()
                }
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to save agent',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to save agent',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    // Handle delete
    const handleDelete = async () => {
        if (!agent || !confirm('Are you sure you want to delete this agent?')) return

        try {
            setLoading(true)
            const response = await fetch(`/api/agents/${agent.id}`, {
                method: 'DELETE'
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Agent deleted successfully'
                })
                router.push('/dashboard/agents')
            } else {
                const data = await response.json()
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to delete agent',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete agent',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    // Toggle active status
    const toggleActive = async () => {
        if (!agent) return

        try {
            const newStatus = !formData.isActive
            const response = await fetch(`/api/agents/${agent.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive: newStatus })
            })

            if (response.ok) {
                setFormData({ ...formData, isActive: newStatus })
                toast({
                    title: 'Success',
                    description: `Agent ${newStatus ? 'activated' : 'deactivated'}`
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

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between sticky top-0 bg-background z-10 py-4 border-b">
                <div className="flex items-center gap-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => router.push('/dashboard/agents')}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to Agents
                    </Button>
                    <div>
                        <h1 className="text-2xl font-bold">{agent ? formData.name : 'New Agent'}</h1>
                        {agent && (
                            <p className="text-sm text-muted-foreground">{formData.slug}</p>
                        )}
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    {agent && (
                        <>
                            <div className="flex items-center gap-2">
                                <Label htmlFor="active-toggle">Active</Label>
                                <Switch
                                    id="active-toggle"
                                    checked={formData.isActive}
                                    onCheckedChange={toggleActive}
                                />
                            </div>
                            <Button
                                variant="destructive"
                                size="sm"
                                onClick={handleDelete}
                                disabled={loading}
                            >
                                <Trash2 className="h-4 w-4 mr-2" />
                                Delete
                            </Button>
                        </>
                    )}
                    <Button
                        onClick={handleSave}
                        disabled={loading}
                    >
                        <Save className="h-4 w-4 mr-2" />
                        {loading ? 'Saving...' : 'Save'}
                    </Button>
                </div>
            </div>

            {/* Content */}
            <Card>
                <CardContent className="pt-6">
                    <Tabs defaultValue="basic" className="w-full">
                        <TabsList className={`grid w-full ${agent ? 'grid-cols-5' : 'grid-cols-4'}`}>
                            <TabsTrigger value="basic">Basic Info</TabsTrigger>
                            <TabsTrigger value="config">Configuration</TabsTrigger>
                            <TabsTrigger value="tools">Tools</TabsTrigger>
                            {formData.agentType === 'master' && (
                                <TabsTrigger value="routing">Routing</TabsTrigger>
                            )}
                            {agent && (
                                <TabsTrigger value="test">🧪 Test</TabsTrigger>
                            )}
                        </TabsList>

                        {/* Basic Info Tab */}
                        <TabsContent value="basic" className="space-y-4 mt-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <Label htmlFor="name">Name *</Label>
                                    <Input
                                        id="name"
                                        value={formData.name}
                                        onChange={(e) => handleNameChange(e.target.value)}
                                        placeholder="e.g., Master Agent"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="slug">Slug *</Label>
                                    <Input
                                        id="slug"
                                        value={formData.slug}
                                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                        placeholder="e.g., master-agent"
                                    />
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="description">Description</Label>
                                <Textarea
                                    id="description"
                                    value={formData.description || ''}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Brief description of this agent's purpose"
                                />
                            </div>

                            <div>
                                <Label htmlFor="agentType">Agent Type *</Label>
                                <select
                                    id="agentType"
                                    value={formData.agentType}
                                    onChange={(e) => setFormData({ ...formData, agentType: e.target.value as any })}
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                                >
                                    <option value="master">Master (Router)</option>
                                    <option value="specialized">Specialized</option>
                                    <option value="outbound">Outbound</option>
                                </select>
                            </div>

                            <div>
                                <Label>Channels *</Label>
                                <div className="flex gap-4 mt-2">
                                    {['voice', 'chat', 'whatsapp', 'email'].map((channel) => (
                                        <label key={channel} className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={formData.channels.includes(channel)}
                                                onChange={() => toggleChannel(channel)}
                                                className="rounded"
                                            />
                                            <span className="capitalize">{channel}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </TabsContent>

                        {/* Configuration Tab */}
                        <TabsContent value="config" className="space-y-6 mt-4">
                            {/* System Prompt */}
                            <div>
                                <Label htmlFor="systemPrompt">System Prompt *</Label>
                                <Textarea
                                    id="systemPrompt"
                                    value={formData.systemPrompt}
                                    onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
                                    placeholder="You are a helpful assistant..."
                                    rows={8}
                                />
                            </div>

                            {/* Voice Settings */}
                            {formData.channels.includes('voice') && (
                                <div className="space-y-4 border p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold">Voice Settings</h3>

                                    <div>
                                        <Label htmlFor="voiceId">Voice Model</Label>
                                        <select
                                            id="voiceId"
                                            value={formData.voiceConfig?.voiceId || 'aura-asteria-en'}
                                            onChange={(e) => setFormData({
                                                ...formData,
                                                voiceConfig: { ...formData.voiceConfig, voiceId: e.target.value }
                                            })}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                                        >
                                            {DEEPGRAM_VOICES.map((voice) => (
                                                <option key={voice.value} value={voice.value}>
                                                    {voice.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <Label htmlFor="voiceGreeting">Greeting Message</Label>
                                        <Input
                                            id="voiceGreeting"
                                            value={formData.voiceConfig?.greeting || ''}
                                            onChange={(e) => setFormData({
                                                ...formData,
                                                voiceConfig: { ...formData.voiceConfig, greeting: e.target.value }
                                            })}
                                            placeholder="Hello! How can I help you today?"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Chat/WhatsApp LLM Settings */}
                            {(formData.channels.includes('chat') || formData.channels.includes('whatsapp')) && (
                                <div className="space-y-4 border p-4 rounded-lg">
                                    <h3 className="text-lg font-semibold">LLM Settings (Chat/WhatsApp)</h3>
                                    <p className="text-sm text-muted-foreground">
                                        Voice uses the provider's bundled LLM. Chat and WhatsApp need a separate LLM provider.
                                    </p>

                                    <div>
                                        <Label htmlFor="llmProvider">LLM Provider</Label>
                                        <select
                                            id="llmProvider"
                                            value={formData.llmConfig?.provider || ''}
                                            onChange={(e) => setFormData({
                                                ...formData,
                                                llmConfig: {
                                                    ...formData.llmConfig,
                                                    provider: e.target.value as 'openai' | 'anthropic',
                                                    integrationId: '',
                                                    model: ''
                                                }
                                            })}
                                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                                        >
                                            <option value="">Select Provider</option>
                                            <option value="openai">OpenAI</option>
                                            <option value="anthropic">Anthropic</option>
                                        </select>
                                    </div>

                                    {formData.llmConfig?.provider && (
                                        <>
                                            <div>
                                                <Label htmlFor="llmModel">Model</Label>
                                                <select
                                                    id="llmModel"
                                                    value={formData.llmConfig?.model || ''}
                                                    onChange={(e) => setFormData({
                                                        ...formData,
                                                        llmConfig: { ...formData.llmConfig, model: e.target.value }
                                                    })}
                                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                                                >
                                                    <option value="">Select Model</option>
                                                    {formData.llmConfig.provider === 'openai' && (
                                                        <>
                                                            <option value="gpt-4o">GPT-4o</option>
                                                            <option value="gpt-4o-mini">GPT-4o Mini</option>
                                                            <option value="gpt-4-turbo">GPT-4 Turbo</option>
                                                            <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                                                        </>
                                                    )}
                                                    {formData.llmConfig.provider === 'anthropic' && (
                                                        <>
                                                            <option value="claude-3-5-sonnet-20241022">Claude 3.5 Sonnet</option>
                                                            <option value="claude-3-opus-20240229">Claude 3 Opus</option>
                                                            <option value="claude-3-sonnet-20240229">Claude 3 Sonnet</option>
                                                            <option value="claude-3-haiku-20240307">Claude 3 Haiku</option>
                                                        </>
                                                    )}
                                                </select>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <Label htmlFor="temperature">Temperature</Label>
                                                    <Input
                                                        id="temperature"
                                                        type="number"
                                                        step="0.1"
                                                        min="0"
                                                        max="2"
                                                        value={formData.llmConfig?.temperature || 0.7}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            llmConfig: { ...formData.llmConfig, temperature: parseFloat(e.target.value) }
                                                        })}
                                                    />
                                                </div>
                                                <div>
                                                    <Label htmlFor="maxTokens">Max Tokens</Label>
                                                    <Input
                                                        id="maxTokens"
                                                        type="number"
                                                        value={formData.llmConfig?.maxTokens || 1000}
                                                        onChange={(e) => setFormData({
                                                            ...formData,
                                                            llmConfig: { ...formData.llmConfig, maxTokens: parseInt(e.target.value) }
                                                        })}
                                                    />
                                                </div>
                                            </div>

                                            <div className="text-sm text-muted-foreground bg-blue-50 border border-blue-200 rounded p-3">
                                                <p className="font-medium text-blue-900 mb-1">Note:</p>
                                                <p className="text-blue-800">
                                                    Make sure you have configured {formData.llmConfig.provider === 'openai' ? 'OpenAI' : 'Anthropic'} integration
                                                    in the Integrations page before using this agent.
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}

                            {/* Advanced Settings */}
                            <div className="space-y-4 border p-4 rounded-lg">
                                <h3 className="text-lg font-semibold">Advanced Settings</h3>

                                <div>
                                    <Label htmlFor="maxTurns">Max Conversation Turns</Label>
                                    <Input
                                        id="maxTurns"
                                        type="number"
                                        value={formData.maxTurns || 50}
                                        onChange={(e) => setFormData({ ...formData, maxTurns: parseInt(e.target.value) })}
                                    />
                                </div>

                                <div>
                                    <Label htmlFor="fallbackMessage">Fallback Message</Label>
                                    <Input
                                        id="fallbackMessage"
                                        value={formData.fallbackMessage || ''}
                                        onChange={(e) => setFormData({ ...formData, fallbackMessage: e.target.value })}
                                        placeholder="I apologize, but I need to transfer you to a specialist."
                                    />
                                </div>
                            </div>
                        </TabsContent>

                        {/* Tools Tab */}
                        <TabsContent value="tools" className="space-y-4 mt-4">
                            <div>
                                <Label>Allowed Tools</Label>
                                <p className="text-sm text-muted-foreground mb-4">
                                    Select which tools this agent can use
                                </p>

                                <div className="space-y-2">
                                    {['checkAvailability', 'confirmAppointment', 'findActiveAppointmentByPhone', 'getTestResults', 'processPayment', 'scheduleFollowup'].map((tool) => (
                                        <div key={tool} className="flex items-center space-x-2">
                                            <input
                                                type="checkbox"
                                                id={`tool-${tool}`}
                                                checked={formData.allowedTools?.includes(tool)}
                                                onChange={() => {
                                                    const tools = formData.allowedTools?.includes(tool)
                                                        ? formData.allowedTools.filter(t => t !== tool)
                                                        : [...(formData.allowedTools || []), tool]
                                                    setFormData({ ...formData, allowedTools: tools })
                                                }}
                                                className="rounded"
                                            />
                                            <Label htmlFor={`tool-${tool}`} className="font-mono text-sm">
                                                {tool}
                                            </Label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </TabsContent>

                        {/* Routing Tab */}
                        {formData.agentType === 'master' && (
                            <TabsContent value="routing" className="mt-4">
                                {agent && <HandoffTable agentId={agent.id} tenantId={tenantId} />}
                                {!agent && (
                                    <p className="text-sm text-muted-foreground">
                                        Save the agent first to configure routing rules.
                                    </p>
                                )}
                            </TabsContent>
                        )}

                        {/* Test Tab */}
                        {agent && (
                            <TabsContent value="test" className="mt-4">
                                <TestTab agent={agent} tenantId={tenantId} />
                            </TabsContent>
                        )}
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    )
}
