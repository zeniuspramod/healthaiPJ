'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { PlatformLeadForm } from './platform-lead-form'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui/components/card'
import { Button } from '@healthai/ui/components/button'
import { Badge } from '@healthai/ui/components/badge'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@healthai/ui/components/table'
import { Input } from '@healthai/ui/components/input'
import { useToast } from '@healthai/ui/components/use-toast'
import { LeadImportDialog } from '@healthai/ui'
import { Building2, Phone, Mail, TrendingUp, Search, Star, CheckCircle2, Eye } from 'lucide-react'

interface PlatformLead {
    id: string
    organizationName: string
    contactName: string
    email: string
    phone: string
    type: string
    source: string
    status: string
    score: number
    interestedPlan?: string
    city?: string
    state?: string
    country?: string
    createdAt: string
    convertedToTenant: boolean
}

export function PlatformLeadManagement() {
    const { toast } = useToast()
    const router = useRouter()
    const [leads, setLeads] = useState<PlatformLead[]>([])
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
            toast({
                title: 'Error',
                description: 'Failed to load leads',
                variant: 'destructive'
            })
        } finally {
            setLoading(false)
        }
    }

    const getStatusBadge = (status: string) => {
        const colors: Record<string, string> = {
            new: 'bg-blue-500',
            contacted: 'bg-yellow-500',
            demo_scheduled: 'bg-purple-500',
            trial: 'bg-green-500',
            converted: 'bg-green-600',
            lost: 'bg-gray-500'
        }

        return (
            <Badge className={colors[status] || 'bg-gray-500'}>
                {status.replace('_', ' ')}
            </Badge>
        )
    }

    const getScoreBadge = (score: number) => {
        if (score >= 80) return <Badge className="bg-green-600">🔥 Hot ({score})</Badge>
        if (score >= 60) return <Badge className="bg-yellow-600">⚡ Warm ({score})</Badge>
        return <Badge variant="secondary">❄️ Cold ({score})</Badge>
    }

    const getTypeBadge = (type: string) => {
        const icons: Record<string, string> = {
            diagnostic_center: '🏥',
            hospital: '🏨',
            clinic: '⚕️'
        }

        return (
            <Badge variant="outline">
                {icons[type]} {type.replace('_', ' ')}
            </Badge>
        )
    }

    const filteredLeads = leads.filter(lead =>
        lead.organizationName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.contactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        lead.phone.includes(searchTerm)
    )

    if (loading) {
        return <div>Loading leads...</div>
    }

    return (
        <div className="space-y-4">
            {/* Stats Cards */}
            <div className="grid grid-cols-5 gap-4">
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
                        <CardTitle className="text-sm font-medium">In Trial</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-purple-600">
                            {leads.filter(l => l.status === 'trial').length}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Converted</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-blue-600">
                            {leads.filter(l => l.convertedToTenant).length}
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
                                ? ((leads.filter(l => l.convertedToTenant).length / leads.length) * 100).toFixed(1)
                                : 0}%
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters & Search */}
            <div className="flex justify-between items-center">
                <div className="flex gap-2">
                    {['all', 'new', 'contacted', 'demo_scheduled', 'trial', 'converted'].map((status) => (
                        <Button
                            key={status}
                            variant={filter === status ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setFilter(status)}
                            className="capitalize"
                        >
                            {status.replace('_', ' ')}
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
                            <CardTitle className="text-[#1E3A5F]">Platform Leads</CardTitle>
                            <CardDescription>Manage and track tenant acquisition leads</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <PlatformLeadForm onSuccess={fetchLeads} />
                            <LeadImportDialog
                                apiEndpoint="/api/leads/import"
                                templateEndpoint="/api/leads/import/template"
                                onImportComplete={fetchLeads}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Organization</TableHead>
                                <TableHead>Contact</TableHead>
                                <TableHead>Type</TableHead>
                                <TableHead>Location</TableHead>
                                <TableHead>Source</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Score</TableHead>
                                <TableHead>Plan Interest</TableHead>
                                <TableHead>Created</TableHead>
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredLeads.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={10} className="text-center text-muted-foreground">
                                        No leads found
                                    </TableCell>
                                </TableRow>
                            ) : (
                                filteredLeads.map((lead) => (
                                    <TableRow key={lead.id}>
                                        <TableCell>
                                            <div className="space-y-1">
                                                <div className="font-medium flex items-center gap-2">
                                                    <Building2 className="h-4 w-4 text-muted-foreground" />
                                                    {lead.organizationName}
                                                </div>
                                                {lead.convertedToTenant && (
                                                    <Badge variant="outline" className="text-xs bg-green-50">
                                                        <CheckCircle2 className="h-3 w-3 mr-1" />
                                                        Converted
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <div className="space-y-1 text-sm">
                                                <div className="font-medium">{lead.contactName}</div>
                                                <div className="flex items-center gap-1 text-muted-foreground">
                                                    <Phone className="h-3 w-3" />
                                                    {lead.phone}
                                                </div>
                                                <div className="flex items-center gap-1 text-muted-foreground">
                                                    <Mail className="h-3 w-3" />
                                                    {lead.email}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>{getTypeBadge(lead.type)}</TableCell>
                                        <TableCell className="text-sm">
                                            {lead.city && lead.state ? `${lead.city}, ${lead.state}` : lead.city || lead.state || '-'}
                                        </TableCell>
                                        <TableCell className="capitalize text-sm">{lead.source.replace('_', ' ')}</TableCell>
                                        <TableCell>{getStatusBadge(lead.status)}</TableCell>
                                        <TableCell>{getScoreBadge(lead.score)}</TableCell>
                                        <TableCell>
                                            {lead.interestedPlan ? (
                                                <Badge variant="outline" className="capitalize">
                                                    {lead.interestedPlan}
                                                </Badge>
                                            ) : (
                                                '-'
                                            )}
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground">
                                            {new Date(lead.createdAt).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            <Button size="icon" variant="ghost" onClick={() => router.push(`/leads/${lead.id}`)}>
                                                <Eye className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div >
    )
}
