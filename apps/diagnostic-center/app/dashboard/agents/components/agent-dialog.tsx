'use client'

import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    Tabs,
    TabsContent,
    TabsList,
    TabsTrigger,
    Input,
    Label,
    Textarea,
    Select,
    Checkbox,
    Button
} from '@healthai/ui'
import { useToast } from '@healthai/ui'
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

export function AgentDialog({
    agent,
    open,
    onClose,
    tenantId
}: {
    agent?: any
    open: boolean
    onClose: (refresh?: boolean) => void
    tenantId: string
}) {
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
        priority: 0
    })
    const [loading, setLoading] = useState(false)
    const [tools, setTools] = useState<string[]>([])
    const [llmIntegrations, setLlmIntegrations] = useState<any[]>([])
    const { toast } = useToast()

    // Load form data when agent changes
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
        } else {
            // Reset for new agent
            setFormData({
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
                priority: 0
            })
        }
    }, [agent])

    // Fetch available tools from registry
    useEffect(() => {
        if (open) {
            // TODO: Fetch from tool registry API
            // For now, hardcoded list
            setTools([
                'checkAvailability',
                'confirmAppointment',
                'findActiveAppointmentByPhone',
                'getTestResults',
                'processPayment',
                'scheduleFollowup'
            ])

            // TODO: Fetch LLM integrations
            // For now, empty array
            setLlmIntegrations([])
        }
    }, [open])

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

    // Handle tool toggle
    const toggleTool = (tool: string) => {
        const allowedTools = formData.allowedTools?.includes(tool)
            ? formData.allowedTools.filter(t => t !== tool)
            : [...(formData.allowedTools || []), tool]
        setFormData({ ...formData, allowedTools })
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
                onClose(true) // Refresh list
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

    return (
        <Dialog open={open} onOpenChange={() => onClose()}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>
                        {agent ? 'Edit Agent' : 'Create Agent'}
                    </DialogTitle>
                </DialogHeader>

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
                    <TabsContent value="basic" className="space-y-4">
                        <div>
                            <Label htmlFor="name">Name *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => handleNameChange(e.target.value)}
                                placeholder="Customer Support Agent"
                            />
                        </div>

                        <div>
                            <Label htmlFor="slug">Slug *</Label>
                            <Input
                                id="slug"
                                value={formData.slug}
                                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                                placeholder="support-agent"
                            />
                            <p className="text-sm text-muted-foreground mt-1">
                                Lowercase letters, numbers, and hyphens only
                            </p>
                        </div>

                        <div>
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description || ''}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Handles customer support inquiries"
                            />
                        </div>

                        <div>
                            <Label htmlFor="agentType">Agent Type *</Label>
                            <select
                                id="agentType"
                                value={formData.agentType}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    agentType: e.target.value as any,
                                    isRouter: e.target.value === 'master'
                                })}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                            >
                                <option value="master">Master (Router)</option>
                                <option value="specialized">Specialized</option>
                                <option value="outbound">Outbound</option>
                            </select>
                        </div>

                        <div>
                            <Label>Channels *</Label>
                            <div className="space-y-2 mt-2">
                                {['voice', 'chat', 'whatsapp', 'email'].map((channel) => (
                                    <div key={channel} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`channel-${channel}`}
                                            checked={formData.channels.includes(channel)}
                                            onCheckedChange={() => toggleChannel(channel)}
                                        />
                                        <Label htmlFor={`channel-${channel}`} className="capitalize">
                                            {channel}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </TabsContent>

                    {/* Configuration Tab */}
                    <TabsContent value="config" className="space-y-4">
                        <div>
                            <Label htmlFor="systemPrompt">System Prompt *</Label>
                            <Textarea
                                id="systemPrompt"
                                value={formData.systemPrompt}
                                onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
                                className="min-h-[200px] font-mono text-sm"
                                placeholder="You are a helpful assistant..."
                            />
                            <p className="text-sm text-muted-foreground mt-1">
                                Define the agent's personality and instructions
                            </p>
                        </div>

                        {/* Voice Settings */}
                        {formData.channels.includes('voice') && (
                            <div className="border p-4 rounded-lg space-y-4">
                                <h3 className="font-medium">Voice Settings</h3>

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
                            <div className="border p-4 rounded-lg space-y-4">
                                <h3 className="font-medium">LLM Settings (Chat/WhatsApp)</h3>
                                <p className="text-sm text-muted-foreground">
                                    Voice uses Deepgram's bundled LLM. Chat and WhatsApp need a separate LLM provider.
                                </p>

                                {/* TODO: Add LLM provider selection when integrations are available */}
                                <div className="text-sm text-muted-foreground">
                                    LLM configuration will be available once you configure OpenAI or Anthropic integrations.
                                </div>
                            </div>
                        )}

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
                    </TabsContent>

                    {/* Tools Tab */}
                    <TabsContent value="tools" className="space-y-4">
                        <div>
                            <Label>Allowed Tools</Label>
                            <p className="text-sm text-muted-foreground mb-4">
                                Select which tools this agent can use
                            </p>

                            <div className="space-y-2">
                                {tools.map((tool) => (
                                    <div key={tool} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={`tool-${tool}`}
                                            checked={formData.allowedTools?.includes(tool)}
                                            onCheckedChange={() => toggleTool(tool)}
                                        />
                                        <Label htmlFor={`tool-${tool}`} className="font-mono text-sm">
                                            {tool}
                                        </Label>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </TabsContent>

                    {/* Routing Tab (Master only) */}
                    {formData.agentType === 'master' && (
                        <TabsContent value="routing" className="space-y-4">
                            {agent ? (
                                <HandoffTable agentId={agent.id} tenantId={tenantId} />
                            ) : (
                                <div className="border rounded-lg p-8 text-center text-muted-foreground">
                                    <p className="mb-2">Save the agent first</p>
                                    <p className="text-sm">Handoff rules can be configured after creating the agent</p>
                                </div>
                            )}
                        </TabsContent>
                    )}

                    {/* Test Tab (Existing agents only) */}
                    {agent && (
                        <TabsContent value="test" className="space-y-4">
                            <TestTab agent={agent} />
                        </TabsContent>
                    )}
                </Tabs>

                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => onClose()} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={loading}>
                        {loading ? 'Saving...' : agent ? 'Update Agent' : 'Create Agent'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
