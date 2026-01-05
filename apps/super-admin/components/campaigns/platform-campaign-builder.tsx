"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle, Button, Input, Label, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Badge } from '@healthai/ui'
import { Calendar, Send, Users, Target, Mail, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'

interface PlatformCampaignBuilderProps {
    onSave?: (campaign: any) => void
}

export function PlatformCampaignBuilder({ onSave }: PlatformCampaignBuilderProps) {
    const [loading, setLoading] = useState(false)
    const [step, setStep] = useState(1)

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        type: 'onboarding',
        targetAudience: {
            tenantType: '',
            subscriptionTier: '',
            region: '',
        },
        emailSubject: '',
        emailTemplate: '',
        startDate: '',
        endDate: '',

        // Advanced
        triggerType: 'manual', // manual, event
        triggerEvent: '',
        steps: [] as Array<{
            order: number
            delayMinutes: number
            type: string
            subject: string
            content: string
        }>
    })

    const addStep = () => {
        const newStep = {
            order: formData.steps.length + 1,
            delayMinutes: 0,
            type: 'email',
            subject: formData.emailSubject || '',
            content: formData.emailTemplate || ''
        }
        setFormData({
            ...formData,
            steps: [...formData.steps, newStep]
        })
    }

    const removeStep = (index: number) => {
        const newSteps = [...formData.steps]
        newSteps.splice(index, 1)
        // Reorder
        newSteps.forEach((s, i) => s.order = i + 1)
        setFormData({ ...formData, steps: newSteps })
    }

    const updateStep = (index: number, field: string, value: any) => {
        const newSteps = [...formData.steps]
        newSteps[index] = { ...newSteps[index], [field]: value }
        setFormData({ ...formData, steps: newSteps })
    }

    const handleSave = async () => {
        setLoading(true)
        try {
            const response = await fetch('/api/campaigns', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            })

            if (!response.ok) throw new Error('Failed to create campaign')

            const { campaign } = await response.json()

            toast.success('Platform campaign created successfully')

            onSave?.(campaign)

            // Reset form
            setFormData({
                name: '',
                description: '',
                type: 'onboarding',
                targetAudience: {
                    tenantType: '',
                    subscriptionTier: '',
                    region: '',
                },
                emailSubject: '',
                emailTemplate: '',
                startDate: '',
                endDate: '',
                triggerType: 'manual',
                triggerEvent: '',
                steps: []
            })
            setStep(1)
        } catch (error) {
            toast.error('Failed to create campaign')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="space-y-6">
            {/* Progress Steps */}
            <div className="flex items-center justify-between">
                {[1, 2, 3].map((s) => (
                    <div key={s} className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= s ? 'bg-primary text-primary-foreground' : 'bg-muted'
                            }`}>
                            {s}
                        </div>
                        {s < 3 && <div className={`w-20 h-1 ${step > s ? 'bg-primary' : 'bg-muted'}`} />}
                    </div>
                ))}
            </div>

            {/* Step 1: Basic Info */}
            {step === 1 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Campaign Details</CardTitle>
                        <CardDescription>Basic information about your B2B campaign</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="name">Campaign Name *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., New Tenant Onboarding Campaign"
                            />
                        </div>

                        <div>
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Describe your campaign..."
                                rows={3}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="type">Campaign Type</Label>
                                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="onboarding">Onboarding</SelectItem>
                                        <SelectItem value="upsell">Upsell</SelectItem>
                                        <SelectItem value="retention">Retention</SelectItem>
                                        <SelectItem value="announcement">Announcement</SelectItem>
                                        <SelectItem value="educational">Educational</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="triggerType">Trigger Logic</Label>
                                <Select value={formData.triggerType} onValueChange={(value) => setFormData({ ...formData, triggerType: value })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="manual">Manual / Scheduled</SelectItem>
                                        <SelectItem value="event">Automated (Event)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {formData.triggerType === 'event' && (
                            <div>
                                <Label htmlFor="triggerEvent">Trigger Event</Label>
                                <Select value={formData.triggerEvent} onValueChange={(value) => setFormData({ ...formData, triggerEvent: value })}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select event..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="TENANT_CREATED">New Tenant Created</SelectItem>
                                        <SelectItem value="SUBSCRIPTION_UPDATED">Subscription Updated</SelectItem>
                                        <SelectItem value="TRIAL_ENDING">Trial Ending soon</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        )}

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="startDate">Start Date *</Label>
                                <Input
                                    id="startDate"
                                    type="date"
                                    value={formData.startDate}
                                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                                />
                            </div>

                            <div>
                                <Label htmlFor="endDate">End Date</Label>
                                <Input
                                    id="endDate"
                                    type="date"
                                    value={formData.endDate}
                                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                                />
                            </div>
                        </div>

                        <Button onClick={() => setStep(2)} className="w-full">
                            Next: Target Audience
                        </Button>
                    </CardContent>
                </Card>
            )}

            {/* Step 2: Target Audience */}
            {step === 2 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Target className="h-5 w-5" />
                            Target Audience
                        </CardTitle>
                        <CardDescription>Define which tenants should receive this campaign</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="tenantType">Tenant Type</Label>
                            <Select
                                value={formData.targetAudience.tenantType || 'all'}
                                onValueChange={(value) => setFormData({
                                    ...formData,
                                    targetAudience: { ...formData.targetAudience, tenantType: value === 'all' ? '' : value }
                                })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="All Types" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Types</SelectItem>
                                    <SelectItem value="diagnostic_center">Diagnostic Centers</SelectItem>
                                    <SelectItem value="hospital">Hospitals</SelectItem>
                                    <SelectItem value="clinic">Clinics</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="subscriptionTier">Subscription Tier</Label>
                            <Select
                                value={formData.targetAudience.subscriptionTier || 'all'}
                                onValueChange={(value) => setFormData({
                                    ...formData,
                                    targetAudience: { ...formData.targetAudience, subscriptionTier: value === 'all' ? '' : value }
                                })}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="All Tiers" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Tiers</SelectItem>
                                    <SelectItem value="free">Free</SelectItem>
                                    <SelectItem value="basic">Basic</SelectItem>
                                    <SelectItem value="professional">Professional</SelectItem>
                                    <SelectItem value="enterprise">Enterprise</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div>
                            <Label htmlFor="region">Region</Label>
                            <Input
                                id="region"
                                value={formData.targetAudience.region}
                                onChange={(e) => setFormData({
                                    ...formData,
                                    targetAudience: { ...formData.targetAudience, region: e.target.value }
                                })}
                                placeholder="e.g., Mumbai, Delhi, or leave blank for all"
                            />
                        </div>

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                                Back
                            </Button>
                            <Button onClick={() => setStep(3)} className="flex-1">
                                Next: Email Content
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Step 3: Email Content */}
            {step === 3 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Mail className="h-5 w-5" />
                            Email Content
                        </CardTitle>
                        <CardDescription>Create your email message</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Legacy Single Email Mode (Backwards Compat or Simple Mode) 
                            If no steps are added, we treat the main fields as "Step 1" implicitely 
                            BUT for this revamp, let's force the list builder if they want multiple steps.
                        */}

                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <Label>Drip Sequence Steps</Label>
                                <Button size="sm" variant="secondary" onClick={addStep}>
                                    <Plus className="h-4 w-4 mr-2" /> Add Step
                                </Button>
                            </div>

                            {formData.steps.length === 0 && (
                                <div className="text-center p-8 border border-dashed rounded-lg text-muted-foreground">
                                    No steps defined. Add a step to create a sequence.<br />
                                    <span className="text-xs">(If left empty, we will use the single email subject/template below for a 1-step campaign)</span>
                                </div>
                            )}

                            {formData.steps.map((step, idx) => (
                                <Card key={idx}>
                                    <CardHeader className="py-3 px-4 flex flex-row items-center justify-between space-y-0">
                                        <div className="font-semibold text-sm">Step {idx + 1}</div>
                                        <Button variant="ghost" size="icon" onClick={() => removeStep(idx)} className="h-6 w-6 text-destructive">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </CardHeader>
                                    <CardContent className="px-4 py-3 space-y-3">
                                        <div className="grid grid-cols-3 gap-3">
                                            <div className="col-span-1">
                                                <Label className="text-xs">Wait (Minutes)</Label>
                                                <Input
                                                    type="number"
                                                    min="0"
                                                    value={step.delayMinutes}
                                                    onChange={(e) => updateStep(idx, 'delayMinutes', parseInt(e.target.value))}
                                                />
                                            </div>
                                            <div className="col-span-2">
                                                <Label className="text-xs">Subject</Label>
                                                <Input
                                                    value={step.subject}
                                                    onChange={(e) => updateStep(idx, 'subject', e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <Label className="text-xs">Content</Label>
                                            <Textarea
                                                value={step.content}
                                                onChange={(e) => updateStep(idx, 'content', e.target.value)}
                                                rows={3}
                                            />
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {formData.steps.length === 0 && (
                            <>
                                <div className="border-t pt-4">
                                    <Label className="mb-2 block">Quick Single Email (Fallback)</Label>
                                    <div>
                                        <Label htmlFor="emailSubject">Email Subject *</Label>
                                        <Input
                                            id="emailSubject"
                                            value={formData.emailSubject}
                                            onChange={(e) => setFormData({ ...formData, emailSubject: e.target.value })}
                                            placeholder="Welcome to HealthAI Platform!"
                                        />
                                    </div>

                                    <div className="mt-2">
                                        <Label htmlFor="emailTemplate">Email Content *</Label>
                                        <Textarea
                                            id="emailTemplate"
                                            value={formData.emailTemplate}
                                            onChange={(e) => setFormData({ ...formData, emailTemplate: e.target.value })}
                                            placeholder="Email content..."
                                            rows={5}
                                        />
                                    </div>
                                </div>
                            </>
                        )}

                        <div className="border rounded-lg p-4 space-y-2">
                            <h4 className="font-semibold">Campaign Summary</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>Name:</div>
                                <div className="font-medium">{formData.name || '-'}</div>
                                <div>Type:</div>
                                <div className="font-medium capitalize">{formData.type}</div>
                                <div>Target:</div>
                                <div className="font-medium">
                                    {formData.targetAudience.tenantType || 'All Types'}
                                </div>
                                <div>Start Date:</div>
                                <div className="font-medium">{formData.startDate || '-'}</div>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                                Back
                            </Button>
                            <Button onClick={handleSave} disabled={loading} className="flex-1">
                                <Send className="h-4 w-4 mr-2" />
                                {loading ? 'Saving...' : 'Save Campaign'}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
