'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@healthai/ui'
import { Button } from '@healthai/ui'
import { Input } from '@healthai/ui'
import { Label } from '@healthai/ui'
import { Textarea } from '@healthai/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@healthai/ui'
import { Checkbox } from '@healthai/ui'
import { Badge } from '@healthai/ui'
import { Calendar, Send, Users, Target, MessageSquare } from 'lucide-react'
import { toast } from 'sonner'

interface CampaignBuilderProps {
    onSave?: (campaign: any) => void
    onExecute?: (campaignId: string) => void
}

export function CampaignBuilder({ onSave, onExecute }: CampaignBuilderProps) {
    const [loading, setLoading] = useState(false)
    const [step, setStep] = useState(1)

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        type: 'promotional',
        objective: 'patient_acquisition',
        channels: [] as string[],
        targetAudience: {
            ageMin: '',
            ageMax: '',
            gender: '',
            city: '',
            whatsappConsent: true,
            includeLeads: false
        },
        whatsappTemplate: '',
        smsTemplate: '',
        emailSubject: '',
        emailTemplate: '',
        offerType: '',
        offerValue: '',
        offerCode: '',
        startDate: '',
        endDate: ''
    })

    const handleChannelToggle = (channel: string) => {
        setFormData(prev => ({
            ...prev,
            channels: prev.channels.includes(channel)
                ? prev.channels.filter(c => c !== channel)
                : [...prev.channels, channel]
        }))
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

            toast.success('Campaign created successfully')

            onSave?.(campaign)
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
                {[1, 2, 3, 4].map((s) => (
                    <div key={s} className="flex items-center">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${step >= s ? 'bg-primary text-primary-foreground' : 'bg-muted'
                            }`}>
                            {s}
                        </div>
                        {s < 4 && <div className={`w-20 h-1 ${step > s ? 'bg-primary' : 'bg-muted'}`} />}
                    </div>
                ))}
            </div>

            {/* Step 1: Basic Info */}
            {step === 1 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Campaign Details</CardTitle>
                        <CardDescription>Basic information about your campaign</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label htmlFor="name">Campaign Name *</Label>
                            <Input
                                id="name"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Summer Health Checkup Offer"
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
                                        <SelectItem value="promotional">Promotional</SelectItem>
                                        <SelectItem value="educational">Educational</SelectItem>
                                        <SelectItem value="seasonal">Seasonal</SelectItem>
                                        <SelectItem value="birthday">Birthday</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="objective">Objective</Label>
                                <Select value={formData.objective} onValueChange={(value) => setFormData({ ...formData, objective: value })}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="patient_acquisition">Patient Acquisition</SelectItem>
                                        <SelectItem value="appointment_booking">Appointment Booking</SelectItem>
                                        <SelectItem value="test_promotion">Test Promotion</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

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
                        <CardDescription>Define who should receive this campaign</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="ageMin">Min Age</Label>
                                <Input
                                    id="ageMin"
                                    type="number"
                                    value={formData.targetAudience.ageMin}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        targetAudience: { ...formData.targetAudience, ageMin: e.target.value }
                                    })}
                                    placeholder="18"
                                />
                            </div>

                            <div>
                                <Label htmlFor="ageMax">Max Age</Label>
                                <Input
                                    id="ageMax"
                                    type="number"
                                    value={formData.targetAudience.ageMax}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        targetAudience: { ...formData.targetAudience, ageMax: e.target.value }
                                    })}
                                    placeholder="65"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="gender">Gender</Label>
                                <Select
                                    value={formData.targetAudience.gender || 'all'}
                                    onValueChange={(value) => setFormData({
                                        ...formData,
                                        targetAudience: { ...formData.targetAudience, gender: value === 'all' ? '' : value }
                                    })}
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="All" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All</SelectItem>
                                        <SelectItem value="male">Male</SelectItem>
                                        <SelectItem value="female">Female</SelectItem>
                                        <SelectItem value="other">Other</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="city">City</Label>
                                <Input
                                    id="city"
                                    value={formData.targetAudience.city}
                                    onChange={(e) => setFormData({
                                        ...formData,
                                        targetAudience: { ...formData.targetAudience, city: e.target.value }
                                    })}
                                    placeholder="e.g., Mumbai"
                                />
                            </div>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="whatsappConsent"
                                checked={formData.targetAudience.whatsappConsent}
                                onCheckedChange={(checked) => setFormData({
                                    ...formData,
                                    targetAudience: { ...formData.targetAudience, whatsappConsent: checked as boolean }
                                })}
                            />
                            <Label htmlFor="whatsappConsent">Only WhatsApp consented patients</Label>
                        </div>

                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="includeLeads"
                                checked={formData.targetAudience.includeLeads}
                                onCheckedChange={(checked) => setFormData({
                                    ...formData,
                                    targetAudience: { ...formData.targetAudience, includeLeads: checked as boolean }
                                })}
                            />
                            <Label htmlFor="includeLeads">Include leads</Label>
                        </div>

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                                Back
                            </Button>
                            <Button onClick={() => setStep(3)} className="flex-1">
                                Next: Channels & Content
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Step 3: Channels & Content */}
            {step === 3 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MessageSquare className="h-5 w-5" />
                            Channels & Content
                        </CardTitle>
                        <CardDescription>Select channels and create your message</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <Label>Select Channels *</Label>
                            <div className="flex gap-4 mt-2">
                                {['whatsapp', 'sms', 'email'].map((channel) => (
                                    <div key={channel} className="flex items-center space-x-2">
                                        <Checkbox
                                            id={channel}
                                            checked={formData.channels.includes(channel)}
                                            onCheckedChange={() => handleChannelToggle(channel)}
                                        />
                                        <Label htmlFor={channel} className="capitalize">{channel}</Label>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {formData.channels.includes('whatsapp') && (
                            <div>
                                <Label htmlFor="whatsappTemplate">WhatsApp Message</Label>
                                <Textarea
                                    id="whatsappTemplate"
                                    value={formData.whatsappTemplate}
                                    onChange={(e) => setFormData({ ...formData, whatsappTemplate: e.target.value })}
                                    placeholder="Hi {patient_name}! Get 20% off on our health checkup package. Use code {offer_code}."
                                    rows={4}
                                />
                                <p className="text-xs text-muted-foreground mt-1">
                                    Use {'{patient_name}'}, {'{offer_code}'}, {'{offer_value}'} for personalization
                                </p>
                            </div>
                        )}

                        {formData.channels.includes('sms') && (
                            <div>
                                <Label htmlFor="smsTemplate">SMS Message</Label>
                                <Textarea
                                    id="smsTemplate"
                                    value={formData.smsTemplate}
                                    onChange={(e) => setFormData({ ...formData, smsTemplate: e.target.value })}
                                    placeholder="Hi {patient_name}! Get 20% off. Code: {offer_code}"
                                    rows={3}
                                />
                            </div>
                        )}

                        {formData.channels.includes('email') && (
                            <>
                                <div>
                                    <Label htmlFor="emailSubject">Email Subject</Label>
                                    <Input
                                        id="emailSubject"
                                        value={formData.emailSubject}
                                        onChange={(e) => setFormData({ ...formData, emailSubject: e.target.value })}
                                        placeholder="Special Health Checkup Offer"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="emailTemplate">Email Content</Label>
                                    <Textarea
                                        id="emailTemplate"
                                        value={formData.emailTemplate}
                                        onChange={(e) => setFormData({ ...formData, emailTemplate: e.target.value })}
                                        placeholder="Email content..."
                                        rows={6}
                                    />
                                </div>
                            </>
                        )}

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                                Back
                            </Button>
                            <Button onClick={() => setStep(4)} className="flex-1">
                                Next: Offer Details
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}

            {/* Step 4: Offer & Review */}
            {step === 4 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Offer Details & Review</CardTitle>
                        <CardDescription>Add offer details and review your campaign</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="grid grid-cols-3 gap-4">
                            <div>
                                <Label htmlFor="offerType">Offer Type</Label>
                                <Select value={formData.offerType} onValueChange={(value) => setFormData({ ...formData, offerType: value })}>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select..." />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="percentage">Percentage</SelectItem>
                                        <SelectItem value="fixed">Fixed Amount</SelectItem>
                                        <SelectItem value="free_test">Free Test</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div>
                                <Label htmlFor="offerValue">Offer Value</Label>
                                <Input
                                    id="offerValue"
                                    value={formData.offerValue}
                                    onChange={(e) => setFormData({ ...formData, offerValue: e.target.value })}
                                    placeholder="e.g., 20% or ₹500"
                                />
                            </div>

                            <div>
                                <Label htmlFor="offerCode">Offer Code</Label>
                                <Input
                                    id="offerCode"
                                    value={formData.offerCode}
                                    onChange={(e) => setFormData({ ...formData, offerCode: e.target.value })}
                                    placeholder="e.g., HEALTH20"
                                />
                            </div>
                        </div>

                        <div className="border rounded-lg p-4 space-y-2">
                            <h4 className="font-semibold">Campaign Summary</h4>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                                <div>Name:</div>
                                <div className="font-medium">{formData.name || '-'}</div>
                                <div>Type:</div>
                                <div className="font-medium capitalize">{formData.type}</div>
                                <div>Channels:</div>
                                <div className="flex gap-1">
                                    {formData.channels.map(ch => (
                                        <Badge key={ch} variant="secondary" className="capitalize">{ch}</Badge>
                                    ))}
                                </div>
                                <div>Start Date:</div>
                                <div className="font-medium">{formData.startDate || '-'}</div>
                            </div>
                        </div>

                        <div className="flex gap-2">
                            <Button variant="outline" onClick={() => setStep(3)} className="flex-1">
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
