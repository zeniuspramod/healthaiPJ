'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui'
import { Input } from '@healthai/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@healthai/ui'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@healthai/ui'
import { LeadImportDialog } from '@healthai/ui'
import {
    Search,
    Filter,
    UserPlus,
    Phone,
    Mail,
    Calendar,
    TrendingUp,
    Users,
    Target,
    Star,
    MessageSquare,
    Loader2,
    CheckCircle2
} from 'lucide-react'
import { toast } from 'sonner'

interface Lead {
    id: string
    firstName: string
    lastName: string
    phone: string
    email?: string
    source: string
    status: string
    score: number
    interestedTests: string[]
    createdAt: string
}

export function LeadManagement() {
    const [leads, setLeads] = useState<Lead[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState<string>('all')
    const [searchTerm, setSearchTerm] = useState('')

    useEffect(() => {
        fetchLeads()
    }, [filter])

    const fetchLeads = async () => {
        try {
            const params = new URLSearchParams()
            if (filter !== 'all') params.append('status', filter)

            const response = await fetch(`/api/leads?${params}`)
            if (!response.ok) throw new Error('Failed to fetch leads')

            const { leads } = await response.json()
            setLeads(leads)
        } catch (error) {
            toast.error('Failed to load leads')
        } finally {
            setLoading(false)
        }
    }

    const getStatusBadge = (status: string) => {
        const variants: Record<string, any> = {
            new: 'default',
            contacted: 'secondary',
            interested: 'default',
            appointment_booked: 'default',
            converted: 'default',
            lost: 'secondary'
        }

        const colors: Record<string, string> = {
            new: 'bg-blue-500',
            contacted: 'bg-yellow-500',
            interested: 'bg-green-500',
            appointment_booked: 'bg-purple-500',
            converted: 'bg-green-600',
            lost: 'bg-gray-500'
        }

        return (
            <Badge variant={variants[status] || 'default'} className={colors[status]}>
                {status.replace('_', ' ')}
            </Badge>
        )
    }

    const getScoreBadge = (score: number) => {
        if (score >= 80) return <Badge className="bg-green-600">Hot ({score})</Badge>
        if (score >= 60) return <Badge className="bg-yellow-600">Warm ({score})</Badge>
        return <Badge variant="secondary">Cold ({score})</Badge>
    }

    const getSourceIcon = (source: string) => {
        const icons: Record<string, string> = {
            whatsapp_bot: '💬',
            website: '🌐',
            walk_in: '🚶',
            referral: '👥',
            campaign: '📢',
            phone: '📞'
        }
        return icons[source] || '📋'
    }

    const filteredLeads = leads.filter(lead =>
        lead.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.phone.includes(searchTerm)
    )

    if (loading) {
        return <div>Loading leads...</div>
    }

    return (
        <div className="space-y-4">
            {/* Stats Cards */}
            <div className="grid grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{leads.length}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Hot Leads</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {leads.filter(l => l.score >= 80).length}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Converted</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">
                            {leads.filter(l => l.status === 'converted').length}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Conversion Rate</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {leads.length > 0
                                ? ((leads.filter(l => l.status === 'converted').length / leads.length) * 100).toFixed(1)
                                : 0}%
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters & Search */}
            <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    {['all', 'new', 'contacted', 'interested', 'converted'].map((status) => (
                        <Button
                            key={status}
                            variant={filter === status ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setFilter(status)}
                            className="capitalize"
                        >
                            {status}
                        </Button>
                    ))}
                </div>

                <div className="relative w-64">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search leads..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-8"
                    />
                </div>
            </div>

            {/* Leads Table */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Patient Leads</CardTitle>
                            <CardDescription>Manage and track patient acquisition leads</CardDescription>
                        </div>
                        <LeadImportDialog
                            apiEndpoint="/api/leads/import"
                            templateEndpoint="/api/leads/import/template"
                            onImportComplete={fetchLeads}
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Source</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Score</TableHead>
                                <TableHead>Interested In</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredLeads.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                                        No leads found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredLeads.map((lead) => (
                                    <TableRow key={lead.id}>
                                        <TableCell className="font-medium">
                                            {lead.firstName} {lead.lastName}
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                <div className="flex items-center gap-1">
                                                    <Phone className="h-3 w-3" />
                                                    {lead.phone}
                                                </div>
                                                {lead.email && (
                                                    <div className="flex items-center gap-1 text-muted-foreground">
                                                        <Mail className="h-3 w-3" />
                                                        {lead.email}
                                                    </div>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-1">
                                                <span>{getSourceIcon(lead.source)}</span>
                                                <span className="text-sm capitalize">{lead.source.replace('_', ' ')}</span>
                                            </div>
                                        </TableCell>
                                        <TableCell>{getStatusBadge(lead.status)}</TableCell>
                                        <TableCell>{getScoreBadge(lead.score)}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                {lead.interestedTests.slice(0, 2).map((test, idx) => (
                                                    <Badge key={idx} variant="outline" className="text-xs">
                                                        {test}
                                                    </Badge>
                                                ))}
                                                {lead.interestedTests.length > 2 && (
                                                    <Badge variant="outline" className="text-xs">
                                                        +{lead.interestedTests.length - 2}
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {new Date(lead.createdAt).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            <Button size="sm" variant="ghost">
                                                View
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
