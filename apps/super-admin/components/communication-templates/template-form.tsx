"use client"

import { useState, useEffect } from "react"
import {
    Button,
    Input,
    Label,
    Textarea,
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    Switch,
    Card,
    CardContent,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter
} from "@healthai/ui" // verify exports from ui package
import { Plus, X, Wand2, Loader2 } from "lucide-react"

// Mock available variables - in real app fetching from a registry
const AVAILABLE_VARIABLES = [
    { label: "Patient Name", value: "patient_name" },
    { label: "Patient ID", value: "patient_id" },
    { label: "Doctor Name", value: "doctor_name" },
    { label: "Appointment Date", value: "appointment_date" },
    { label: "Appointment Time", value: "appointment_time" },
    { label: "Clinic Name", value: "clinic_name" },
    { label: "Portal URL", value: "portal_url" },
]

interface TemplateFormProps {
    initialData?: any
    onSubmit: (data: any) => void
    onCancel: () => void
    isSubmitting?: boolean
}

export function TemplateForm({ initialData, onSubmit, onCancel, isSubmitting }: TemplateFormProps) {
    const [formData, setFormData] = useState({
        name: "",
        type: "EMAIL",
        category: "",
        language: "en",
        subject: "",
        content: "",
        header: "",
        footer: "",
        isSystem: false,
        isShared: false,
        variables: [] as string[],
        metadata: {
            buttons: [] as any[]
        }
    })

    useEffect(() => {
        if (initialData) {
            setFormData({
                ...initialData,
                metadata: initialData.metadata || { buttons: [] },
                variables: initialData.variables || []
            })
        }
    }, [initialData])

    const [showAiDialog, setShowAiDialog] = useState(false)
    const [isGenerating, setIsGenerating] = useState(false)
    const [aiPrompt, setAiPrompt] = useState("")

    const handleAIGenerate = async () => {
        if (!aiPrompt) return

        setIsGenerating(true)
        try {
            const res = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    prompt: `Create a ${formData.type} template for ${formData.category}. ${aiPrompt}`,
                    context: {
                        type: formData.type,
                        category: formData.category,
                        clinicName: "HealthAI Clinic"
                    }
                })
            })

            if (!res.ok) throw new Error('Generation failed')

            const data = await res.json()

            // Append or replace? Let's append if not empty, or replace.
            const newContent = formData.content ? formData.content + "\n\n" + data.content : data.content
            handleChange('content', newContent)

            // Also try to extract variables if possible? Service does it on save.
            setShowAiDialog(false)
        } catch (e) {
            console.error(e)
            // Toast would be nice here but we didn't import useToast hook in props.
        } finally {
            setIsGenerating(false)
        }
    }

    const handleChange = (field: string, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }))
    }

    const insertVariable = (variable: string) => {
        const tag = `{{${variable}}}`
        setFormData(prev => {
            const newContent = prev.content + tag
            const newVariables = prev.variables.includes(variable)
                ? prev.variables
                : [...prev.variables, variable]

            return {
                ...prev,
                content: newContent,
                variables: newVariables
            }
        })
    }

    const addButton = () => {
        setFormData(prev => ({
            ...prev,
            metadata: {
                ...prev.metadata,
                buttons: [...(prev.metadata.buttons || []), { type: 'quick_reply', text: '' }]
            }
        }))
    }

    const updateButton = (index: number, field: string, value: string) => {
        const newButtons = [...formData.metadata.buttons]
        newButtons[index] = { ...newButtons[index], [field]: value }
        setFormData(prev => ({
            ...prev,
            metadata: { ...prev.metadata, buttons: newButtons }
        }))
    }

    const removeButton = (index: number) => {
        const newButtons = [...formData.metadata.buttons]
        newButtons.splice(index, 1)
        setFormData(prev => ({
            ...prev,
            metadata: { ...prev.metadata, buttons: newButtons }
        }))
    }

    return (
        <div className="space-y-6 max-w-2xl mx-auto p-1">
            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Template Name</Label>
                    <Input
                        placeholder="e.g. Appointment Reminder"
                        value={formData.name}
                        onChange={e => handleChange('name', e.target.value)}
                    />
                </div>
                <div className="space-y-2">
                    <Label>Category</Label>
                    <Select value={formData.category} onValueChange={v => handleChange('category', v)}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select category" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="appointment_reminder">Appointment Reminder</SelectItem>
                            <SelectItem value="result_ready">Result Ready</SelectItem>
                            <SelectItem value="welcome">Welcome</SelectItem>
                            <SelectItem value="marketing">Marketing</SelectItem>
                            <SelectItem value="billing">Billing</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                    <Label>Channel</Label>
                    <Select
                        value={formData.type}
                        onValueChange={v => handleChange('type', v)}
                        disabled={!!initialData} // Lock type on edit simplifies things
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="EMAIL">Email</SelectItem>
                            <SelectItem value="SMS">SMS</SelectItem>
                            <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
                            <SelectItem value="VOICE">Voice</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="space-y-2">
                    <Label>Language</Label>
                    <Select value={formData.language} onValueChange={v => handleChange('language', v)}>
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="en">English (en)</SelectItem>
                            <SelectItem value="es">Spanish (es)</SelectItem>
                            <SelectItem value="hi">Hindi (hi)</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {formData.type === 'EMAIL' && (
                <div className="space-y-2">
                    <Label>Subject Line</Label>
                    <div className="flex gap-2">
                        <Input
                            placeholder="Email Subject"
                            value={formData.subject}
                            onChange={e => handleChange('subject', e.target.value)}
                        />
                        {/* Variable insert for subject could go here too */}
                    </div>
                </div>
            )}

            <div className="space-y-2">
                <div className="flex justify-between items-center">
                    <Label>Content</Label>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setShowAiDialog(true)}>
                            <Wand2 className="w-3 h-3 mr-2" />
                            AI Generate
                        </Button>
                        <Select onValueChange={insertVariable}>
                            <SelectTrigger className="w-[180px] h-8 text-xs">
                                <SelectValue placeholder="Insert Variable" />
                            </SelectTrigger>
                            <SelectContent>
                                {AVAILABLE_VARIABLES.map(v => (
                                    <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {formData.type === 'WHATSAPP' && (
                    <Input
                        placeholder="Header (Optional)"
                        value={formData.header}
                        onChange={e => handleChange('header', e.target.value)}
                        className="mb-2"
                    />
                )}

                <Textarea
                    placeholder="Type your message content here..."
                    className="min-h-[200px] font-mono text-sm shadow-inner"
                    value={formData.content}
                    onChange={e => handleChange('content', e.target.value)}
                />

                {formData.type === 'WHATSAPP' && (
                    <Input
                        placeholder="Footer (Optional)"
                        value={formData.footer}
                        onChange={e => handleChange('footer', e.target.value)}
                        className="mt-2"
                    />
                )}

            </div>

            <Dialog open={showAiDialog} onOpenChange={setShowAiDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Generate Content with AI</DialogTitle>
                        <DialogDescription>
                            Describe what you want to communicate, and AI will draft the template for you.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <Label>Instructions</Label>
                            <Textarea
                                placeholder="e.g. Remind patient about payment for blood test. Be polite but firm."
                                value={aiPrompt}
                                onChange={e => setAiPrompt(e.target.value)}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setShowAiDialog(false)}>Cancel</Button>
                        <Button onClick={handleAIGenerate} disabled={isGenerating || !aiPrompt}>
                            {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Generate
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {formData.type === 'WHATSAPP' && (
                <div className="space-y-2 border p-3 rounded-md">
                    <div className="flex justify-between items-center">
                        <Label>Interactive Buttons (Optional)</Label>
                        <Button variant="ghost" size="sm" onClick={addButton}>
                            <Plus className="w-3 h-3 mr-1" /> Add Button
                        </Button>
                    </div>
                    {formData.metadata.buttons?.map((btn: any, idx: number) => (
                        <div key={idx} className="flex gap-2 items-center">
                            <Select
                                value={btn.type}
                                onValueChange={v => updateButton(idx, 'type', v)}
                            >
                                <SelectTrigger className="w-[120px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="quick_reply">Quick Reply</SelectItem>
                                    <SelectItem value="url">Link</SelectItem>
                                    <SelectItem value="phone_number">Call</SelectItem>
                                </SelectContent>
                            </Select>
                            <Input
                                placeholder="Button Text"
                                value={btn.text}
                                onChange={e => updateButton(idx, 'text', e.target.value)}
                            />
                            {btn.type === 'url' && (
                                <Input
                                    placeholder="https://..."
                                    value={btn.url}
                                    onChange={e => updateButton(idx, 'url', e.target.value)}
                                />
                            )}
                            {btn.type === 'phone_number' && (
                                <Input
                                    placeholder="+1..."
                                    value={btn.phone_number}
                                    onChange={e => updateButton(idx, 'phone_number', e.target.value)}
                                />
                            )}
                            <Button variant="ghost" size="icon" onClick={() => removeButton(idx)}>
                                <X className="w-4 h-4 text-muted-foreground" />
                            </Button>
                        </div>
                    ))}
                </div>
            )}

            <div className="flex gap-6 pt-4 border-t">
                <div className="flex items-center space-x-2">
                    <Switch
                        id="isSystem"
                        checked={formData.isSystem}
                        onCheckedChange={c => handleChange('isSystem', c)}
                    />
                    <Label htmlFor="isSystem">System Template</Label>
                </div>
                <div className="flex items-center space-x-2">
                    <Switch
                        id="isShared"
                        checked={formData.isShared}
                        onCheckedChange={c => handleChange('isShared', c)}
                    />
                    <Label htmlFor="isShared">Share with Tenants</Label>
                </div>
            </div>

            <div className="flex justify-end gap-3 pt-6">
                <Button variant="outline" onClick={onCancel} disabled={isSubmitting}>Cancel</Button>
                <Button onClick={() => onSubmit(formData)} disabled={isSubmitting}>
                    {initialData ? 'Update Template' : 'Create Template'}
                </Button>
            </div>
        </div>
    )
}
