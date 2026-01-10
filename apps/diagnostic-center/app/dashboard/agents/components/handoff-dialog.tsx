'use client'

import { useState, useEffect } from 'react'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    Input,
    Label,
    Textarea,
    Button,
    Select
} from '@healthai/ui'
import { useToast } from '@healthai/ui'
import { X } from 'lucide-react'

type Handoff = {
    id?: string
    toAgentId: string
    intent?: string
    keywords: string[]
    confidence: number
    handoffMessage?: string
    returnToMaster: boolean
    priority: number
}

export function HandoffDialog({
    open,
    onClose,
    agentId,
    tenantId,
    handoff
}: {
    open: boolean
    onClose: (refresh?: boolean) => void
    agentId: string
    tenantId: string
    handoff?: any
}) {
    const [formData, setFormData] = useState<Handoff>({
        toAgentId: '',
        intent: '',
        keywords: [],
        confidence: 0.7,
        handoffMessage: '',
        returnToMaster: true,
        priority: 0
    })
    const [keywordInput, setKeywordInput] = useState('')
    const [agents, setAgents] = useState<any[]>([])
    const [loading, setLoading] = useState(false)
    const { toast } = useToast()

    // Load agents
    useEffect(() => {
        if (open) {
            fetchAgents()
        }
    }, [open])

    // Load handoff data
    useEffect(() => {
        if (handoff) {
            setFormData({
                toAgentId: handoff.toAgentId,
                intent: handoff.intent || '',
                keywords: handoff.keywords || [],
                confidence: handoff.confidence || 0.7,
                handoffMessage: handoff.handoffMessage || '',
                returnToMaster: handoff.returnToMaster ?? true,
                priority: handoff.priority || 0
            })
        } else {
            setFormData({
                toAgentId: '',
                intent: '',
                keywords: [],
                confidence: 0.7,
                handoffMessage: '',
                returnToMaster: true,
                priority: 0
            })
        }
    }, [handoff])

    const fetchAgents = async () => {
        try {
            const response = await fetch(`/api/agents?status=active`)
            const data = await response.json()

            if (response.ok) {
                // Filter out current agent
                setAgents(data.agents.filter((a: any) => a.id !== agentId))
            }
        } catch (error) {
            console.error('Failed to fetch agents:', error)
        }
    }

    const addKeyword = () => {
        if (keywordInput.trim() && !formData.keywords.includes(keywordInput.trim())) {
            setFormData({
                ...formData,
                keywords: [...formData.keywords, keywordInput.trim().toLowerCase()]
            })
            setKeywordInput('')
        }
    }

    const removeKeyword = (keyword: string) => {
        setFormData({
            ...formData,
            keywords: formData.keywords.filter(k => k !== keyword)
        })
    }

    const handleSave = async () => {
        try {
            setLoading(true)

            // Validation
            if (!formData.toAgentId) {
                toast({
                    title: 'Validation Error',
                    description: 'Please select a target agent',
                    variant: 'destructive'
                })
                return
            }

            if (formData.keywords.length === 0) {
                toast({
                    title: 'Validation Error',
                    description: 'Please add at least one keyword',
                    variant: 'destructive'
                })
                return
            }

            const url = handoff
                ? `/api/agents/${agentId}/handoffs/${handoff.id}`
                : `/api/agents/${agentId}/handoffs`
            const method = handoff ? 'PATCH' : 'POST'

            const response = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            const data = await response.json()

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: `Handoff rule ${handoff ? 'updated' : 'created'} successfully`
                })
                onClose(true)
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to save handoff rule',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to save handoff rule',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={() => onClose()}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>
                        {handoff ? 'Edit Handoff Rule' : 'Add Handoff Rule'}
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-4">
                    <div>
                        <Label htmlFor="toAgentId">Target Agent *</Label>
                        <select
                            id="toAgentId"
                            value={formData.toAgentId}
                            onChange={(e) => setFormData({ ...formData, toAgentId: e.target.value })}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2"
                        >
                            <option value="">Select agent...</option>
                            {agents.map((agent) => (
                                <option key={agent.id} value={agent.id}>
                                    {agent.name} ({agent.agentType})
                                </option>
                            ))}
                        </select>
                        <p className="text-sm text-muted-foreground mt-1">
                            Agent to transfer the conversation to
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="intent">Intent (Optional)</Label>
                        <Input
                            id="intent"
                            value={formData.intent}
                            onChange={(e) => setFormData({ ...formData, intent: e.target.value })}
                            placeholder="appointment, billing, results"
                        />
                        <p className="text-sm text-muted-foreground mt-1">
                            Specific intent to match (leave empty for keyword-only matching)
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="keywords">Keywords *</Label>
                        <div className="flex gap-2">
                            <Input
                                id="keywords"
                                value={keywordInput}
                                onChange={(e) => setKeywordInput(e.target.value)}
                                onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addKeyword())}
                                placeholder="Type keyword and press Enter"
                            />
                            <Button type="button" onClick={addKeyword}>Add</Button>
                        </div>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {formData.keywords.map((keyword, i) => (
                                <div
                                    key={i}
                                    className="inline-flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded-md text-sm"
                                >
                                    {keyword}
                                    <button
                                        type="button"
                                        onClick={() => removeKeyword(keyword)}
                                        className="hover:bg-primary/20 rounded-full p-0.5"
                                    >
                                        <X className="h-3 w-3" />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                            Trigger words that indicate this handoff should occur
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="confidence">Confidence Threshold</Label>
                        <div className="flex items-center gap-4">
                            <input
                                type="range"
                                id="confidence"
                                min="0"
                                max="1"
                                step="0.05"
                                value={formData.confidence}
                                onChange={(e) => setFormData({ ...formData, confidence: parseFloat(e.target.value) })}
                                className="flex-1"
                            />
                            <span className="text-sm font-medium w-12">
                                {(formData.confidence * 100).toFixed(0)}%
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">
                            Minimum confidence required to trigger handoff
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="priority">Priority</Label>
                        <Input
                            id="priority"
                            type="number"
                            value={formData.priority}
                            onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                            placeholder="0"
                        />
                        <p className="text-sm text-muted-foreground mt-1">
                            Higher priority rules are evaluated first (0 = lowest)
                        </p>
                    </div>

                    <div>
                        <Label htmlFor="handoffMessage">Handoff Message (Optional)</Label>
                        <Textarea
                            id="handoffMessage"
                            value={formData.handoffMessage}
                            onChange={(e) => setFormData({ ...formData, handoffMessage: e.target.value })}
                            placeholder="Let me connect you with our specialist..."
                        />
                        <p className="text-sm text-muted-foreground mt-1">
                            Message to send before transferring (leave empty for silent handoff)
                        </p>
                    </div>

                    <div className="flex items-center space-x-2">
                        <input
                            type="checkbox"
                            id="returnToMaster"
                            checked={formData.returnToMaster}
                            onChange={(e) => setFormData({ ...formData, returnToMaster: e.target.checked })}
                            className="rounded border-gray-300"
                        />
                        <Label htmlFor="returnToMaster" className="font-normal">
                            Return to master agent after completion
                        </Label>
                    </div>
                </div>

                <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={() => onClose()} disabled={loading}>
                        Cancel
                    </Button>
                    <Button onClick={handleSave} disabled={loading}>
                        {loading ? 'Saving...' : handoff ? 'Update Rule' : 'Create Rule'}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    )
}
