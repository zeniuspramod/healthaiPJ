'use client'

import { useState, useEffect } from 'react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Badge,
    Button,
    Switch,
    Input,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from '@healthai/ui'
import { Plus, Pencil, Trash2, Search } from 'lucide-react'
import { useToast } from '@healthai/ui'

type Agent = {
    id: string
    name: string
    slug: string
    description?: string
    agentType: string
    channels: string[]
    isActive: boolean
    priority: number
}

export function AgentList({ tenantId }: { tenantId: string }) {
    const [agents, setAgents] = useState<Agent[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState({ type: 'all', channel: 'all', status: 'all' })
    const [searchQuery, setSearchQuery] = useState('')
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [agentToDelete, setAgentToDelete] = useState<string | null>(null)
    const { toast } = useToast()

    // Fetch agents
    const fetchAgents = async () => {
        try {
            setLoading(true)
            const params = new URLSearchParams()
            if (filter.channel !== 'all') params.set('channel', filter.channel)
            if (filter.type !== 'all') params.set('type', filter.type)
            if (filter.status !== 'all') params.set('status', filter.status)

            const response = await fetch(`/api/agents?${params}`)
            const data = await response.json()

            if (response.ok) {
                setAgents(data.agents)
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to fetch agents',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to fetch agents',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchAgents()
    }, [filter])

    // Filter agents by search query
    const filteredAgents = agents.filter(agent =>
        agent.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        agent.slug.toLowerCase().includes(searchQuery.toLowerCase())
    )

    // Toggle agent status
    const toggleStatus = async (agentId: string, isActive: boolean) => {
        try {
            // Optimistically update local state
            setAgents(prev => prev.map(agent =>
                agent.id === agentId ? { ...agent, isActive } : agent
            ))

            const response = await fetch(`/api/agents/${agentId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ isActive })
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: `Agent ${isActive ? 'activated' : 'deactivated'} successfully`
                })
            } else {
                // Revert on error
                setAgents(prev => prev.map(agent =>
                    agent.id === agentId ? { ...agent, isActive: !isActive } : agent
                ))

                const data = await response.json()
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to update agent',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            // Revert on error
            setAgents(prev => prev.map(agent =>
                agent.id === agentId ? { ...agent, isActive: !isActive } : agent
            ))

            toast({
                title: 'Error',
                description: 'Failed to update agent',
                variant: 'destructive'
            })
        }
    }

    // Delete agent
    const deleteAgent = async () => {
        if (!agentToDelete) return

        try {
            const response = await fetch(`/api/agents/${agentToDelete}`, {
                method: 'DELETE'
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Agent deleted successfully'
                })
                fetchAgents()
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
            setDeleteDialogOpen(false)
            setAgentToDelete(null)
        }
    }

    // Navigate to agent details
    const viewAgent = (agentId: string) => {
        window.location.href = `/dashboard/agents/${agentId}`
    }

    // Navigate to new agent page
    const createAgent = () => {
        window.location.href = '/dashboard/agents/new'
    }

    return (
        <div>
            {/* Header */}
            <div className="flex justify-between items-center mb-6">
                <h1 className="text-3xl font-bold">AI Agents</h1>
                <Button onClick={createAgent}>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Agent
                </Button>
            </div>

            {/* Filters */}
            <div className="flex gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search agents..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <select
                    value={filter.type}
                    onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                    className="border rounded-md px-3 py-2 bg-background"
                >
                    <option value="all">All Types</option>
                    <option value="master">Master</option>
                    <option value="specialized">Specialized</option>
                    <option value="outbound">Outbound</option>
                </select>

                <select
                    value={filter.channel}
                    onChange={(e) => setFilter({ ...filter, channel: e.target.value })}
                    className="border rounded-md px-3 py-2 bg-background"
                >
                    <option value="all">All Channels</option>
                    <option value="voice">Voice</option>
                    <option value="chat">Chat</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                </select>

                <select
                    value={filter.status}
                    onChange={(e) => setFilter({ ...filter, status: e.target.value })}
                    className="border rounded-md px-3 py-2 bg-background"
                >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                </select>
            </div>

            {/* Table */}
            {loading ? (
                <div className="text-center py-10">Loading...</div>
            ) : filteredAgents.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                    No agents found. Create your first agent to get started.
                </div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Channels</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredAgents.map((agent) => (
                            <TableRow key={agent.id}>
                                <TableCell>
                                    <div>
                                        <div className="font-medium">{agent.name}</div>
                                        <div className="text-sm text-muted-foreground">{agent.slug}</div>
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={agent.agentType === 'master' ? 'default' : 'secondary'}>
                                        {agent.agentType}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex gap-1 flex-wrap">
                                        {agent.channels.map((ch) => (
                                            <Badge key={ch} variant="outline">
                                                {ch}
                                            </Badge>
                                        ))}
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Switch
                                        checked={agent.isActive}
                                        onCheckedChange={(checked) => toggleStatus(agent.id, checked)}
                                    />
                                </TableCell>
                                <TableCell className="text-right">
                                    <div className="flex gap-2 justify-end">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => viewAgent(agent.id)}
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => {
                                                setAgentToDelete(agent.id)
                                                setDeleteDialogOpen(true)
                                            }}
                                        >
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            )}



            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Agent?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will deactivate the agent. Active conversations will complete, but new conversations won't be routed to this agent.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={deleteAgent}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
