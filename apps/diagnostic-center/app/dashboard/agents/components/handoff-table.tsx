'use client'

import { useState, useEffect } from 'react'
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Button,
    Badge,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle
} from '@healthai/ui'
import { Plus, Pencil, Trash2, ArrowRight } from 'lucide-react'
import { HandoffDialog } from './handoff-dialog'
import { useToast } from '@healthai/ui'

type Handoff = {
    id: string
    toAgentId: string
    toAgent: {
        id: string
        name: string
        agentType: string
    }
    intent?: string
    keywords: string[]
    confidence: number
    handoffMessage?: string
    returnToMaster: boolean
    priority: number
    isActive: boolean
}

export function HandoffTable({
    agentId,
    tenantId
}: {
    agentId: string
    tenantId: string
}) {
    const [handoffs, setHandoffs] = useState<Handoff[]>([])
    const [loading, setLoading] = useState(true)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [selectedHandoff, setSelectedHandoff] = useState<Handoff | null>(null)
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
    const [handoffToDelete, setHandoffToDelete] = useState<string | null>(null)
    const { toast } = useToast()

    const fetchHandoffs = async () => {
        try {
            setLoading(true)
            const response = await fetch(`/api/agents/${agentId}/handoffs`)
            const data = await response.json()

            if (response.ok) {
                setHandoffs(data.handoffs)
            } else {
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to fetch handoffs',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to fetch handoffs',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchHandoffs()
    }, [agentId])

    const handleEdit = (handoff: Handoff) => {
        setSelectedHandoff(handoff)
        setDialogOpen(true)
    }

    const handleAdd = () => {
        setSelectedHandoff(null)
        setDialogOpen(true)
    }

    const handleDelete = async () => {
        if (!handoffToDelete) return

        try {
            const response = await fetch(`/api/agents/${agentId}/handoffs/${handoffToDelete}`, {
                method: 'DELETE'
            })

            if (response.ok) {
                toast({
                    title: 'Success',
                    description: 'Handoff rule deleted successfully'
                })
                fetchHandoffs()
            } else {
                const data = await response.json()
                toast({
                    title: 'Error',
                    description: data.error || 'Failed to delete handoff',
                    variant: 'destructive'
                })
            }
        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to delete handoff',
                variant: 'destructive'
            })
        } finally {
            setDeleteDialogOpen(false)
            setHandoffToDelete(null)
        }
    }

    const handleDialogClose = (refresh?: boolean) => {
        setDialogOpen(false)
        setSelectedHandoff(null)
        if (refresh) {
            fetchHandoffs()
        }
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h3 className="font-medium text-lg">Handoff Rules</h3>
                    <p className="text-sm text-muted-foreground">
                        Configure when this agent should transfer to specialized agents
                    </p>
                </div>
                <Button size="sm" onClick={handleAdd}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Handoff Rule
                </Button>
            </div>

            {loading ? (
                <div className="text-center py-8">Loading...</div>
            ) : handoffs.length === 0 ? (
                <div className="border rounded-lg p-8 text-center text-muted-foreground">
                    <p className="mb-2">No handoff rules configured</p>
                    <p className="text-sm">Add a handoff rule to route conversations to specialized agents</p>
                </div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Target Agent</TableHead>
                            <TableHead>Intent</TableHead>
                            <TableHead>Keywords</TableHead>
                            <TableHead>Confidence</TableHead>
                            <TableHead>Priority</TableHead>
                            <TableHead>Return</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {handoffs
                            .sort((a, b) => b.priority - a.priority)
                            .map((handoff) => (
                                <TableRow key={handoff.id}>
                                    <TableCell>
                                        <div className="flex items-center gap-2">
                                            <ArrowRight className="h-4 w-4 text-muted-foreground" />
                                            <div>
                                                <p className="font-medium">{handoff.toAgent.name}</p>
                                                <p className="text-xs text-muted-foreground capitalize">
                                                    {handoff.toAgent.agentType}
                                                </p>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        {handoff.intent ? (
                                            <Badge variant="default">{handoff.intent}</Badge>
                                        ) : (
                                            <span className="text-sm text-muted-foreground">Any</span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex gap-1 flex-wrap max-w-xs">
                                            {handoff.keywords.slice(0, 3).map((kw, i) => (
                                                <Badge key={i} variant="outline" className="text-xs">
                                                    {kw}
                                                </Badge>
                                            ))}
                                            {handoff.keywords.length > 3 && (
                                                <Badge variant="outline" className="text-xs">
                                                    +{handoff.keywords.length - 3}
                                                </Badge>
                                            )}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <span className="text-sm">{(handoff.confidence * 100).toFixed(0)}%</span>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="secondary">{handoff.priority}</Badge>
                                    </TableCell>
                                    <TableCell>
                                        {handoff.returnToMaster ? (
                                            <Badge variant="outline" className="text-xs">
                                                ✓ Yes
                                            </Badge>
                                        ) : (
                                            <Badge variant="outline" className="text-xs text-muted-foreground">
                                                ✗ No
                                            </Badge>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex gap-2 justify-end">
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => handleEdit(handoff)}
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                size="sm"
                                                variant="ghost"
                                                onClick={() => {
                                                    setHandoffToDelete(handoff.id)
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

            {/* Handoff Dialog */}
            <HandoffDialog
                open={dialogOpen}
                onClose={handleDialogClose}
                agentId={agentId}
                tenantId={tenantId}
                handoff={selectedHandoff}
            />

            {/* Delete Confirmation */}
            <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Handoff Rule?</AlertDialogTitle>
                        <AlertDialogDescription>
                            This will remove the handoff rule. The agent will no longer transfer conversations based on this rule.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
