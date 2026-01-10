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
    Input,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    ScrollArea
} from '@healthai/ui'
import { Search, Eye, Phone, MessageSquare, Mail, Calendar } from 'lucide-react'
import { useToast } from '@healthai/ui'
import { formatDistanceToNow } from 'date-fns'

type Conversation = {
    id: string
    channel: string
    status: string
    direction: string
    contactName?: string
    contactPhone?: string
    contactEmail?: string
    agent?: {
        id: string
        name: string
        agentType: string
    }
    messageCount: number
    duration?: number
    sentiment?: string
    startedAt: Date
    completedAt?: Date
}

const CHANNEL_ICONS = {
    voice: Phone,
    chat: MessageSquare,
    whatsapp: MessageSquare,
    email: Mail
}

const STATUS_COLORS = {
    active: 'default',
    completed: 'secondary',
    abandoned: 'destructive',
    transferred: 'outline'
}

export function ConversationsList({ tenantId }: { tenantId: string }) {
    const [conversations, setConversations] = useState<Conversation[]>([])
    const [loading, setLoading] = useState(true)
    const [filters, setFilters] = useState({
        agentId: '',
        channel: '',
        status: '',
        search: ''
    })
    const [selectedConversation, setSelectedConversation] = useState<string | null>(null)
    const [conversationDetails, setConversationDetails] = useState<any>(null)
    const [detailsLoading, setDetailsLoading] = useState(false)
    const { toast } = useToast()

    const fetchConversations = async () => {
        try {
            setLoading(true)
            const params = new URLSearchParams()
            if (filters.agentId) params.set('agentId', filters.agentId)
            if (filters.channel) params.set('channel', filters.channel)
            if (filters.status) params.set('status', filters.status)
            if (filters.search) params.set('search', filters.search)

            const response = await fetch(`/api/conversations?${params}`)
            const data = await response.json()

            if (response.ok) {
                setConversations(data.conversations)
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to fetch conversations',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to fetch conversations',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchConversations()
    }, [filters])

    const viewConversation = async (id: string) => {
        try {
            setDetailsLoading(true)
            setSelectedConversation(id)

            const response = await fetch(`/api/conversations/${id}`)
            const data = await response.json()

            if (response.ok) {
                setConversationDetails(data.conversation)
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to load conversation',
                    variant: 'destructive'
                })
                setSelectedConversation(null)
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to load conversation',
                variant: 'destructive'
            })
            setSelectedConversation(null)
        } finally {
            setDetailsLoading(false)
        }
    }

    const formatDuration = (seconds?: number) => {
        if (!seconds) return 'N/A'
        const mins = Math.floor(seconds / 60)
        const secs = seconds % 60
        return `${mins}m ${secs}s`
    }

    return (
        <div>
            {/* Header */}
            <div className="mb-6">
                <h2 className="text-2xl font-bold">Conversations</h2>
                <p className="text-muted-foreground">View and analyze agent conversations</p>
            </div>

            {/* Filters */}
            <div className="flex gap-4 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by name, phone, or email..."
                        value={filters.search}
                        onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                        className="pl-10"
                    />
                </div>

                <select
                    value={filters.channel}
                    onChange={(e) => setFilters({ ...filters, channel: e.target.value })}
                    className="border rounded-md px-3 py-2 bg-background"
                >
                    <option value="">All Channels</option>
                    <option value="voice">Voice</option>
                    <option value="chat">Chat</option>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                </select>

                <select
                    value={filters.status}
                    onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    className="border rounded-md px-3 py-2 bg-background"
                >
                    <option value="">All Status</option>
                    <option value="active">Active</option>
                    <option value="completed">Completed</option>
                    <option value="abandoned">Abandoned</option>
                    <option value="transferred">Transferred</option>
                </select>
            </div>

            {/* Table */}
            {loading ? (
                <div className="text-center py-10">Loading...</div>
            ) : conversations.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                    No conversations found
                </div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Contact</TableHead>
                            <TableHead>Channel</TableHead>
                            <TableHead>Agent</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Messages</TableHead>
                            <TableHead>Duration</TableHead>
                            <TableHead>Started</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {conversations.map((conv) => {
                            const ChannelIcon = CHANNEL_ICONS[conv.channel as keyof typeof CHANNEL_ICONS] || MessageSquare
                            return (
                                <TableRow key={conv.id}>
                                    <TableCell>
                                        <div>
                                            <p className="font-medium">{conv.contactName || 'Unknown'}</p>
                                            <p className="text-sm text-muted-foreground">
                                                {conv.contactPhone || conv.contactEmail || 'No contact info'}
                                            </p>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <ChannelIcon className="h-4 w-4" />
                                            <span className="capitalize">{conv.channel}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {conv.agent ? (
                                            <div>
                                                <p className="font-medium text-sm">{conv.agent.name}</p>
                                                <p className="text-xs text-muted-foreground capitalize">
                                                    {conv.agent.agentType}
                                                </p>
                                            </div>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">No agent</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={STATUS_COLORS[conv.status as keyof typeof STATUS_COLORS] as any}>
                                            {conv.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>{conv.messageCount}</TableCell>
                                    <TableCell>{formatDuration(conv.duration)}</TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                                            <Calendar className="h-3 w-3" />
                                            {formatDistanceToNow(new Date(conv.startedAt), { addSuffix: true })}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            onClick={() => viewConversation(conv.id)}
                                        >
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            )
                        })}
                    </TableBody>
                </Table>
            )}

            {/* Conversation Details Dialog */}
            <Dialog open={!!selectedConversation} onOpenChange={() => setSelectedConversation(null)}>
                <DialogContent className="max-w-3xl max-h-[90vh]">
                    <DialogHeader>
                        <DialogTitle>Conversation Details</DialogTitle>
                    </DialogHeader>

                    {detailsLoading ? (
                        <div className="text-center py-10">Loading...</div>
                    ) : conversationDetails ? (
                        <div className="space-y-4">
                            {/* Conversation Info */}
                            <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                                <div>
                                    <p className="text-sm text-muted-foreground">Contact</p>
                                    <p className="font-medium">
                                        {conversationDetails.contactName || 'Unknown'}
                                    </p>
                                    <p className="text-sm">{conversationDetails.contactPhone || conversationDetails.contactEmail}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Agent</p>
                                    <p className="font-medium">{conversationDetails.agent?.name || 'No agent'}</p>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Status</p>
                                    <Badge variant={STATUS_COLORS[conversationDetails.status as keyof typeof STATUS_COLORS] as any}>
                                        {conversationDetails.status}
                                    </Badge>
                                </div>
                                <div>
                                    <p className="text-sm text-muted-foreground">Duration</p>
                                    <p className="font-medium">{formatDuration(conversationDetails.duration)}</p>
                                </div>
                            </div>

                            {/* Messages */}
                            <div>
                                <h3 className="font-medium mb-2">Messages ({conversationDetails.messages?.length || 0})</h3>
                                <ScrollArea className="h-[400px] border rounded-lg p-4">
                                    <div className="space-y-4">
                                        {conversationDetails.messages?.map((msg: any, i: number) => (
                                            <div
                                                key={i}
                                                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                            >
                                                <div
                                                    className={`max-w-[70%] p-3 rounded-lg ${msg.role === 'user'
                                                            ? 'bg-primary text-primary-foreground'
                                                            : msg.role === 'agent'
                                                                ? 'bg-muted'
                                                                : 'bg-yellow-50 border border-yellow-200'
                                                        }`}
                                                >
                                                    <p className="text-xs font-medium mb-1 capitalize">{msg.role}</p>
                                                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                                    <p className="text-xs opacity-70 mt-1">
                                                        {new Date(msg.createdAt).toLocaleTimeString()}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </ScrollArea>
                            </div>
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>
        </div>
    )
}
