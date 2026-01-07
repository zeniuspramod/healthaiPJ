'use client'

import React, { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { Button } from '@healthai/ui/components/button'
import { Badge } from '@healthai/ui/components/badge'
import { Input } from '@healthai/ui/components/input'
import { Label } from '@healthai/ui/components/label'
import { Textarea } from '@healthai/ui/components/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@healthai/ui/components/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@healthai/ui/components/tabs'
import { Separator } from '@healthai/ui/components/separator'
import { ScrollArea } from '@healthai/ui/components/scroll-area'
import { useToast } from '@healthai/ui/components/use-toast'
import {
    Phone, Mail, CheckCircle2, Ban, UserCheck,
    Activity, FileText, User, MoveRight, Play,
    Edit2, Save, X, Plus, ArrowLeft, Building2
} from 'lucide-react'
import { CreateTenantWizardDialog } from '../../../components/super-admin/create-tenant-wizard-dialog'
import { cn } from '@healthai/ui/lib/utils'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@healthai/ui/components/dialog'
import { SuperAdminLayout } from '@/components/super-admin-layout'
import { LEAD_STATUSES, COUNTRIES, COUNTRY_STATES } from '../../../components/leads/lead-constants'

export default function LeadDetailsPage() {
    const { id } = useParams()
    const router = useRouter()
    const { toast } = useToast()

    const [lead, setLead] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [updating, setUpdating] = useState(false)
    const [convertOpen, setConvertOpen] = useState(false)
    const [orgTypes, setOrgTypes] = useState<any[]>([])
    const [plans, setPlans] = useState<any[]>([])

    // Editing State
    const [isEditing, setIsEditing] = useState(false)
    const [editForm, setEditForm] = useState<any>({})

    // Activity State
    const [activities, setActivities] = useState<any[]>([])
    const [newActivity, setNewActivity] = useState({ type: 'call', notes: '', outcome: '' })
    const [loggingActivity, setLoggingActivity] = useState(false)

    // Notes State
    const [notes, setNotes] = useState('')
    const [savingNotes, setSavingNotes] = useState(false)

    // Campaign State
    const [campaignOpen, setCampaignOpen] = useState(false)
    const [activeCampaigns, setActiveCampaigns] = useState<any[]>([])
    const [selectedCampaignId, setSelectedCampaignId] = useState('')
    const [enrolling, setEnrolling] = useState(false)

    useEffect(() => {
        if (id) {
            fetchLeadDetails()
            fetchOptions()
        }
    }, [id])

    const fetchOptions = async () => {
        try {
            const [orgTypeRes, planRes] = await Promise.all([
                fetch('/api/master/organization-types'),
                fetch('/api/subscription-plans?pageSize=100')
            ])

            if (orgTypeRes.ok) {
                const data = await orgTypeRes.json()
                setOrgTypes(data)
            }

            if (planRes.ok) {
                const data = await planRes.json()
                setPlans(data.plans || [])
            }
        } catch (error) {
            console.error('Failed to fetch options', error)
        }
    }

    const fetchLeadDetails = async () => {
        setLoading(true)
        try {
            // Fetch Lead
            const response = await fetch(`/api/leads`)
            if (!response.ok) throw new Error('Failed to fetch lead')
            const data = await response.json()
            const found = data.leads.find((l: any) => l.id === id) // Ideally specific endpoint

            if (found) {
                setLead(found)
                setEditForm({
                    organizationName: found.organizationName,
                    contactName: found.contactName,
                    email: found.email,
                    phone: found.phone,
                    type: found.type,
                    source: found.source,
                    city: found.city || '',
                    state: found.state || '',
                    country: found.country || 'IN',
                    interestedPlan: found.interestedPlan || '',
                    estimatedBudget: found.estimatedBudget || ''
                })
                setNotes(found.notes || '')

                // If activities are included in response, use them, else empty for now (pending dedicated get)
                setActivities(found.activities || [])
            } else {
                throw new Error('Lead not found')
            }

        } catch (error) {
            toast({
                title: 'Error',
                description: 'Failed to load lead details',
                variant: 'destructive'
            })
            router.push('/leads')
        } finally {
            setLoading(false)
        }
    }

    const handleStatusUpdate = async (newStatus: string) => {
        if (!lead) return
        setUpdating(true)
        try {
            const response = await fetch('/api/leads', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: lead.id,
                    data: { status: newStatus }
                })
            })

            if (!response.ok) throw new Error('Failed to update status')

            setLead({ ...lead, status: newStatus })
            toast({ title: 'Success', description: `Lead status updated to ${newStatus}` })
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' })
        } finally {
            setUpdating(false)
        }
    }

    const handleSaveLead = async () => {
        setUpdating(true)
        try {
            const response = await fetch('/api/leads', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: lead.id,
                    data: editForm
                })
            })

            if (!response.ok) throw new Error('Failed to update lead')

            setLead({ ...lead, ...editForm })
            setIsEditing(false)
            toast({ title: 'Success', description: 'Lead details updated successfully' })
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to update lead details', variant: 'destructive' })
        } finally {
            setUpdating(false)
        }
    }

    const handleSaveNotes = async () => {
        setSavingNotes(true)
        try {
            const response = await fetch('/api/leads', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: lead.id,
                    data: { notes }
                })
            })

            if (!response.ok) throw new Error('Failed to save notes')

            setLead({ ...lead, notes })
            toast({ title: 'Success', description: 'Notes saved successfully' })
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to save notes', variant: 'destructive' })
        } finally {
            setSavingNotes(false)
        }
    }

    const handleLogActivity = async () => {
        if (!newActivity.notes) return

        setLoggingActivity(true)
        try {
            const response = await fetch('/api/leads/activity', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    leadId: lead.id,
                    ...newActivity
                })
            })

            if (!response.ok) throw new Error('Failed to log activity')

            const { activity } = await response.json()
            setActivities([activity, ...activities])
            setNewActivity({ type: 'call', notes: '', outcome: '' })
            toast({ title: 'Success', description: 'Activity logged successfully' })
            fetchLeadDetails()
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to log activity', variant: 'destructive' })
        } finally {
            setLoggingActivity(false)
        }
    }

    const loadCampaigns = async () => {
        try {
            const response = await fetch('/api/campaigns?status=active')
            if (response.ok) {
                const { campaigns } = await response.json()
                setActiveCampaigns(campaigns)
                setCampaignOpen(true)
            }
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to load campaigns', variant: 'destructive' })
        }
    }

    const handleEnrollInCampaign = async () => {
        if (!selectedCampaignId) return
        setEnrolling(true)
        try {
            const response = await fetch('/api/campaigns/enroll', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    campaignId: selectedCampaignId,
                    leadId: lead.id
                })
            })

            if (!response.ok) throw new Error('Failed to enroll')

            toast({ title: 'Success', description: 'Lead enrolled in campaign successfully' })
            setCampaignOpen(false)
            setSelectedCampaignId('')
        } catch (error) {
            toast({ title: 'Error', description: 'Failed to enroll lead', variant: 'destructive' })
        } finally {
            setEnrolling(false)
        }
    }

    const handleConversionSuccess = async (tenantId: string) => {
        await handleStatusUpdate('converted')
        setConvertOpen(false)
        toast({ title: 'Success', description: 'Lead converted to tenant successfully' })
    }

    const handleAction = (action: string) => {
        if (action === 'Convert') {
            setConvertOpen(true)
        }
    }

    // Map lead to tenant initial data
    const getConversionData = () => {
        if (!lead) return undefined

        const selectedOrgType = orgTypes.find((t: any) => t.code === lead.type)
        const selectedPlan = plans.find((p: any) => p.name === lead.interestedPlan)

        return {
            name: lead.organizationName,
            email: lead.email,
            phone: lead.phone,
            type: lead.type || '',
            organizationTypeId: selectedOrgType?.id,
            subscriptionPlanId: selectedPlan?.id,
            primaryContact: {
                name: lead.contactName,
                email: lead.email,
                phone: lead.phone,
                title: 'Administrator'
            },
            street: lead.city || '',
            city: lead.city || '',
            state: lead.state || '',
            country: lead.country || '',
            zipCode: ''
        }
    }

    const conversionData = getConversionData()

    if (loading || !lead) {
        return (
            <SuperAdminLayout>
                <div className="flex h-screen items-center justify-center">
                    <p className="text-muted-foreground">Loading lead details...</p>
                </div>
            </SuperAdminLayout>
        )
    }

    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                {/* Header Area */}
                <div className="flex flex-col gap-6 border-b pb-6">
                    <div className="flex items-center gap-2 text-muted-foreground hover:text-foreground cursor-pointer transition-colors w-fit" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4" />
                        <span>Back to Leads</span>
                    </div>

                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-3">
                                <h1 className="text-3xl font-bold tracking-tight text-[#1E3A5F]">{lead.organizationName}</h1>
                                <Badge variant={lead.convertedToTenant ? 'default' : 'secondary'} className={lead.convertedToTenant ? "bg-green-600" : ""}>
                                    {lead.convertedToTenant ? 'Converted Tenant' : 'Lead'}
                                </Badge>
                                <Badge variant="outline">{lead.type.replace('_', ' ').toUpperCase()}</Badge>
                            </div>
                            <div className="flex flex-wrap items-center gap-6 text-muted-foreground">
                                <span className="flex items-center gap-2"><User className="h-4 w-4" /> {lead.contactName}</span>
                                <span className="flex items-center gap-2"><Mail className="h-4 w-4" /> {lead.email}</span>
                                <span className="flex items-center gap-2"><Phone className="h-4 w-4" /> {lead.phone}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 self-start lg:self-center">
                            {!isEditing ? (
                                <Button variant="outline" onClick={() => setIsEditing(true)}>
                                    <Edit2 className="h-4 w-4 mr-2" />
                                    Edit Details
                                </Button>
                            ) : (
                                <div className="flex gap-2">
                                    <Button variant="ghost" onClick={() => setIsEditing(false)}>
                                        <X className="h-4 w-4 mr-2" /> Cancel
                                    </Button>
                                    <Button onClick={handleSaveLead} disabled={updating}>
                                        <Save className="h-4 w-4 mr-2" /> Save Changes
                                    </Button>
                                </div>
                            )}

                            <Separator orientation="vertical" className="h-8 mx-2 hidden lg:block" />

                            <div className="flex gap-2">
                                <Button variant="outline" onClick={loadCampaigns}>
                                    <Play className="h-4 w-4 mr-2" /> Run Campaign
                                </Button>
                                <Button variant="outline" className="text-destructive hover:text-destructive" onClick={() => handleStatusUpdate('lost')}>
                                    <Ban className="h-4 w-4 mr-2" /> Mark Lost
                                </Button>
                                <Button className="bg-green-600 hover:bg-green-700 text-white" disabled={lead.convertedToTenant} onClick={() => handleAction('Convert')}>
                                    <MoveRight className="h-4 w-4 mr-2" /> Convert to Tenant
                                </Button>
                            </div>
                        </div>
                    </div>

                    {/* Pipeline Visual */}
                    <div className="w-full relative py-4 overflow-x-auto">
                        <div className="absolute top-1/2 left-0 w-full h-1 bg-muted -z-10 transform -translate-y-1/2 rounded-full" />
                        <div className="flex justify-between min-w-[600px] px-4">
                            {LEAD_STATUSES.map((status, index) => {
                                const isCompleted = LEAD_STATUSES.findIndex(s => s.id === lead.status) >= index
                                const isCurrent = lead.status === status.id
                                return (
                                    <div key={status.id}
                                        className="flex flex-col items-center gap-3 cursor-pointer group"
                                        onClick={() => handleStatusUpdate(status.id)}
                                    >
                                        <div className={cn(
                                            "w-10 h-10 rounded-full flex items-center justify-center border-4 transition-all duration-200 bg-background",
                                            isCompleted ? "border-primary text-primary" : "border-muted text-muted-foreground",
                                            isCurrent && "ring-4 ring-primary/20 scale-110 border-primary"
                                        )}>
                                            {isCompleted ? <CheckCircle2 className="h-5 w-5 fill-current" /> : <span className="font-semibold text-sm">{index + 1}</span>}
                                        </div>
                                        <span className={cn(
                                            "text-sm font-medium transition-colors bg-background px-2 rounded-md",
                                            isCompleted ? "text-primary" : "text-muted-foreground"
                                        )}>{status.label}</span>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>

                {/* Main Content Tabs */}
                <Tabs defaultValue="info" className="flex-1 flex flex-col">
                    <TabsList className="w-full justify-start border-b rounded-none bg-transparent p-0 mb-6">
                        <TabsTrigger value="info" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-6 py-3 text-sm font-medium">
                            <User className="h-4 w-4 mr-2" /> Overview
                        </TabsTrigger>
                        <TabsTrigger value="activity" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-6 py-3 text-sm font-medium">
                            <Activity className="h-4 w-4 mr-2" /> Activity Log
                        </TabsTrigger>
                        <TabsTrigger value="notes" className="data-[state=active]:bg-transparent data-[state=active]:border-b-2 data-[state=active]:border-primary data-[state=active]:shadow-none rounded-none px-6 py-3 text-sm font-medium">
                            <FileText className="h-4 w-4 mr-2" /> Notes
                        </TabsTrigger>
                    </TabsList>

                    <div className="flex-1">
                        <TabsContent value="info" className="h-full m-0">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                                <div className="space-y-6 p-6 border rounded-lg bg-card/50">
                                    <h3 className="font-semibold text-lg flex items-center gap-2 text-[#1E3A5F]">
                                        <Building2 className="h-5 w-5" /> Organization Details
                                    </h3>
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Organization Name</Label>
                                            <Input
                                                value={isEditing ? editForm.organizationName : lead.organizationName}
                                                onChange={e => setEditForm({ ...editForm, organizationName: e.target.value })}
                                                readOnly={!isEditing}
                                                className={!isEditing ? "bg-muted/50 border-transparent" : ""}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Organization Type</Label>
                                            {!isEditing ? (
                                                <Input
                                                    value={lead.type}
                                                    readOnly
                                                    className="capitalize bg-muted/50 border-transparent"
                                                />
                                            ) : (
                                                <Select value={editForm.type} onValueChange={v => setEditForm({ ...editForm, type: v })}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select Type" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {orgTypes.length > 0 ? (
                                                            orgTypes.map((type) => (
                                                                <SelectItem key={type.code} value={type.code}>
                                                                    {type.name}
                                                                </SelectItem>
                                                            ))
                                                        ) : (
                                                            <div className="p-2 text-sm text-muted-foreground text-center">No types found</div>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        </div>
                                        <div className="grid grid-cols-3 gap-4">
                                            <div className="space-y-2">
                                                <Label>Country</Label>
                                                {!isEditing ? (
                                                    <Input
                                                        value={lead.country || '-'}
                                                        readOnly
                                                        className="bg-muted/50 border-transparent"
                                                    />
                                                ) : (
                                                    <Select
                                                        value={editForm.country}
                                                        onValueChange={v => setEditForm({ ...editForm, country: v, state: '' })}
                                                    >
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select Country" />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            {COUNTRIES.map(c => (
                                                                <SelectItem key={c.code} value={c.code}>{c.name}</SelectItem>
                                                            ))}
                                                        </SelectContent>
                                                    </Select>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <Label>State</Label>
                                                {!isEditing ? (
                                                    <Input
                                                        value={lead.state || '-'}
                                                        readOnly
                                                        className="bg-muted/50 border-transparent"
                                                    />
                                                ) : (
                                                    (() => {
                                                        const states = editForm.country ? COUNTRY_STATES[editForm.country] : []
                                                        return states && states.length > 0 ? (
                                                            <Select
                                                                value={editForm.state}
                                                                onValueChange={v => setEditForm({ ...editForm, state: v })}
                                                            >
                                                                <SelectTrigger>
                                                                    <SelectValue placeholder="Select State" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    {states.map((s: string) => (
                                                                        <SelectItem key={s} value={s}>{s}</SelectItem>
                                                                    ))}
                                                                </SelectContent>
                                                            </Select>
                                                        ) : (
                                                            <Input
                                                                value={editForm.state || ''}
                                                                onChange={e => setEditForm({ ...editForm, state: e.target.value })}
                                                            />
                                                        )
                                                    })()
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <Label>City</Label>
                                                <Input
                                                    value={isEditing ? (editForm.city || '') : (lead.city || '-')}
                                                    onChange={e => setEditForm({ ...editForm, city: e.target.value })}
                                                    readOnly={!isEditing}
                                                    className={!isEditing ? "bg-muted/50 border-transparent" : ""}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6 p-6 border rounded-lg bg-card/50">
                                    <h3 className="font-semibold text-lg flex items-center gap-2 text-[#1E3A5F]">
                                        <User className="h-5 w-5" /> Contact Information
                                    </h3>
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Contact Name</Label>
                                            <Input
                                                value={isEditing ? editForm.contactName : lead.contactName}
                                                onChange={e => setEditForm({ ...editForm, contactName: e.target.value })}
                                                readOnly={!isEditing}
                                                className={!isEditing ? "bg-muted/50 border-transparent" : ""}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Email</Label>
                                            <Input
                                                value={isEditing ? editForm.email : lead.email}
                                                onChange={e => setEditForm({ ...editForm, email: e.target.value })}
                                                readOnly={!isEditing}
                                                className={!isEditing ? "bg-muted/50 border-transparent" : ""}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Phone</Label>
                                            <Input
                                                value={isEditing ? editForm.phone : lead.phone}
                                                onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                                                readOnly={!isEditing}
                                                className={!isEditing ? "bg-muted/50 border-transparent" : ""}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6 p-6 border rounded-lg bg-card/50">
                                    <h3 className="font-semibold text-lg flex items-center gap-2 text-[#1E3A5F]">
                                        <Activity className="h-5 w-5" /> Deal Information
                                    </h3>
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Label>Interested Plan</Label>
                                            {!isEditing ? (
                                                <Input
                                                    value={lead.interestedPlan || '-'}
                                                    readOnly
                                                    className="capitalize bg-muted/50 border-transparent"
                                                />
                                            ) : (
                                                <Select value={editForm.interestedPlan} onValueChange={v => setEditForm({ ...editForm, interestedPlan: v })}>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select Plan" />
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        {plans.length > 0 ? (
                                                            plans.map((plan) => (
                                                                <SelectItem key={plan.id} value={plan.name}>
                                                                    {plan.name}
                                                                </SelectItem>
                                                            ))
                                                        ) : (
                                                            <div className="p-2 text-sm text-muted-foreground text-center">No plans found</div>
                                                        )}
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Estimated Budget</Label>
                                            <Input
                                                value={isEditing ? (editForm.estimatedBudget || '') : (lead.estimatedBudget || '-')}
                                                onChange={e => setEditForm({ ...editForm, estimatedBudget: e.target.value })}
                                                readOnly={!isEditing}
                                                className={!isEditing ? "bg-muted/50 border-transparent" : ""}
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Source</Label>
                                            <Input
                                                value={isEditing ? editForm.source : lead.source}
                                                onChange={e => setEditForm({ ...editForm, source: e.target.value })}
                                                readOnly={!isEditing}
                                                className={!isEditing ? "capitalize bg-muted/50 border-transparent" : ""}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="activity" className="h-full m-0 max-w-4xl">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                <div className="md:col-span-1 space-y-4">
                                    <div className="border rounded-lg p-4 bg-muted/20 space-y-4 sticky top-6">
                                        <div className="font-semibold text-sm uppercase tracking-wide text-muted-foreground">Log New Activity</div>
                                        <div className="space-y-3">
                                            <Select value={newActivity.type} onValueChange={v => setNewActivity({ ...newActivity, type: v })}>
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="call">Call</SelectItem>
                                                    <SelectItem value="meeting">Meeting</SelectItem>
                                                    <SelectItem value="email">Email</SelectItem>
                                                    <SelectItem value="demo">Demo</SelectItem>
                                                </SelectContent>
                                            </Select>

                                            <Select value={newActivity.outcome} onValueChange={v => setNewActivity({ ...newActivity, outcome: v })}>
                                                <SelectTrigger placeholder="Outcome (optional)">
                                                    <SelectValue placeholder="Select Outcome" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="interested">Interested</SelectItem>
                                                    <SelectItem value="follow_up">Follow Up</SelectItem>
                                                    <SelectItem value="no_answer">No Answer</SelectItem>
                                                    <SelectItem value="rejected">Rejected</SelectItem>
                                                </SelectContent>
                                            </Select>

                                            <Textarea
                                                placeholder="Description..."
                                                rows={3}
                                                value={newActivity.notes}
                                                onChange={e => setNewActivity({ ...newActivity, notes: e.target.value })}
                                            />

                                            <Button className="w-full" onClick={handleLogActivity} disabled={loggingActivity || !newActivity.notes}>
                                                <Plus className="h-4 w-4 mr-2" /> Log Activity
                                            </Button>
                                        </div>
                                    </div>
                                </div>

                                <div className="md:col-span-2 space-y-6">
                                    {activities.length === 0 ? (
                                        <div className="text-center py-20 text-muted-foreground border-2 border-dashed rounded-lg">
                                            <Activity className="h-10 w-10 mx-auto mb-2 opacity-20" />
                                            <p>No activity history logged yet.</p>
                                        </div>
                                    ) : (
                                        activities.map((act, i) => (
                                            <div key={i} className="flex gap-4 p-4 border rounded-lg bg-card shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
                                                <div className={cn("absolute left-0 top-0 bottom-0 w-1",
                                                    act.type === 'call' && "bg-blue-500",
                                                    act.type === 'meeting' && "bg-green-500",
                                                    act.type === 'email' && "bg-orange-500",
                                                    act.type === 'demo' && "bg-purple-500"
                                                )} />
                                                <div className="mt-1">
                                                    {act.type === 'call' && <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-full text-blue-600"><Phone className="h-4 w-4" /></div>}
                                                    {act.type === 'meeting' && <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-full text-green-600"><UserCheck className="h-4 w-4" /></div>}
                                                    {act.type === 'email' && <div className="p-2 bg-orange-100 dark:bg-orange-900/20 rounded-full text-orange-600"><Mail className="h-4 w-4" /></div>}
                                                    {act.type === 'demo' && <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-full text-purple-600"><Play className="h-4 w-4" /></div>}
                                                </div>
                                                <div className="flex-1 space-y-2">
                                                    <div className="flex items-center justify-between">
                                                        <div className="font-semibold capitalize text-lg">{act.type}</div>
                                                        <span className="text-sm text-muted-foreground">
                                                            {new Date(act.createdAt).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <p className="text-muted-foreground">{act.notes}</p>
                                                    {act.outcome && (
                                                        <Badge variant="outline" className="mt-2 text-xs font-normal">
                                                            Outcome: <span className="font-medium ml-1 capitalize">{act.outcome.replace('_', ' ')}</span>
                                                        </Badge>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </TabsContent>

                        <TabsContent value="notes" className="h-[600px] flex flex-col gap-4">
                            <div className="flex-1 bg-card rounded-lg border p-1 relative">
                                <Textarea
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    className="w-full h-full resize-none border-0 focus-visible:ring-0 p-6 text-lg"
                                    placeholder="Add detailed notes about this lead here..."
                                />
                            </div>
                            <div className="flex justify-end">
                                <Button size="lg" onClick={handleSaveNotes} disabled={savingNotes}>
                                    <Save className="h-4 w-4 mr-2" />
                                    Save Activity Notes
                                </Button>
                            </div>
                        </TabsContent>
                    </div>
                </Tabs>

                {/* Campaign Dialog */}
                <Dialog open={campaignOpen} onOpenChange={setCampaignOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Run Campaign</DialogTitle>
                            <DialogDescription>Select an active campaign to enroll this lead.</DialogDescription>
                        </DialogHeader>

                        <div className="py-4 space-y-4">
                            {activeCampaigns.length === 0 ? (
                                <div className="text-center p-4 text-muted-foreground">No active campaigns available.</div>
                            ) : (
                                <Select value={selectedCampaignId} onValueChange={setSelectedCampaignId}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select Campaign" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {activeCampaigns.map(c => (
                                            <SelectItem key={c.id} value={c.id}>{c.name} ({c.type})</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            )}
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => setCampaignOpen(false)}>Cancel</Button>
                            <Button onClick={handleEnrollInCampaign} disabled={enrolling || !selectedCampaignId}>
                                {enrolling ? 'Enrolling...' : 'Enroll Lead'}
                            </Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>

                {/* Convert Dialog */}
                {convertOpen && (
                    <CreateTenantWizardDialog
                        open={convertOpen}
                        onOpenChange={setConvertOpen}
                        onSuccess={handleConversionSuccess}
                        initialData={conversionData as any}
                    />
                )}
            </div>
        </SuperAdminLayout>
    )
}


