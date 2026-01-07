"use client"

import { useState, useEffect } from "react"
import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
    Button,
    Input,
    Label,
    Tabs,
    TabsList,
    TabsTrigger,
    TabsContent,
    Badge,
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    Textarea,
    Switch
} from "@healthai/ui"
import { Save, Trash2, Mic, MessageSquare } from "lucide-react"
import { EmailEditor } from "./editors/email-editor"
import { WhatsAppEditor } from "./editors/whatsapp-editor"
import { AIGenerateDialog } from "./ai-generate-dialog"

interface TemplateEditorPanelProps {
    template: any | null
    onSave: (data: any) => Promise<void>
    onDelete: (id: string) => void
    isSubmitting: boolean
    activeType: string
}

export function TemplateEditorPanel({ template, onSave, onDelete, isSubmitting, activeType }: TemplateEditorPanelProps) {
    const [formData, setFormData] = useState<any>({
        name: '',
        category: 'appointment_reminder',
        language: 'en',
        content: '',
        subject: '',
        variables: [],
        metadata: {}
    })
    const [isDirty, setIsDirty] = useState(false)
    const [isAIOpen, setIsAIOpen] = useState(false)

    const defaultFormData = {
        name: '',
        category: 'appointment_reminder',
        language: 'en',
        content: '',
        subject: '',
        variables: [],
        metadata: {}
    }

    useEffect(() => {
        if (template) {
            setFormData({
                ...defaultFormData,
                ...template,
                // Ensure defaults are used if template fields are null/undefined
                name: template.name || '',
                content: template.content || '',
                metadata: template.metadata || {},
                type: template.type || activeType
            })
            setIsDirty(false)
        } else {
            setFormData({
                ...defaultFormData,
                type: activeType
            })
            setIsDirty(false)
        }
    }, [template, activeType])

    const handleChange = (field: string, value: any) => {
        setFormData((prev: any) => ({ ...prev, [field]: value }))
        setIsDirty(true)
    }

    const handleSave = async () => {
        await onSave(formData)
        setIsDirty(false)
    }

    const handleAIGenerate = async (prompt: string): Promise<string | null> => {
        try {
            const res = await fetch('/api/ai/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt, context: formData })
            })

            if (!res.ok) throw new Error('Generation failed')

            const data = await res.json()
            return data.content
        } catch (e) {
            console.error(e)
            return null
        }
    }

    const handleAIApply = (content: string) => {
        handleChange('content', content)
    }


    if (!template) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground bg-muted/10">
                <div className="p-4 rounded-full bg-muted/20 mb-4">
                    <MessageSquare className="h-8 w-8 opacity-50" />
                </div>
                <h3 className="text-lg font-medium">No Template Selected</h3>
                <p className="text-sm">Select a template from the list to view details.</p>
            </div>
        )
    }

    const type = template.type || activeType

    return (
        <div className="flex flex-col h-full bg-background relative">
            <div className="flex items-center justify-between px-4 py-3 border-b bg-white">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <Input
                            value={formData.name}
                            onChange={(e) => handleChange('name', e.target.value)}
                            className="font-bold text-lg h-auto py-1 px-2 -ml-2 w-[400px]"
                            placeholder="Template Name (Required)"
                        />
                        {isDirty && <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">Unsaved Changes</Badge>}
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <div className="flex items-center space-x-2">
                        <Label htmlFor="is-system" className="text-sm text-muted-foreground">System Template</Label>
                        <Switch
                            id="is-system"
                            checked={formData.isSystem || false}
                            onCheckedChange={(checked) => handleChange('isSystem', checked)}
                        />
                    </div>
                    <div className="h-6 w-px bg-border" />

                    {template.id && (
                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-600 hover:bg-red-50" onClick={() => onDelete(template.id)}>
                            <Trash2 className="h-4 w-4" />
                        </Button>
                    )}
                    <Button onClick={handleSave} disabled={!isDirty || isSubmitting} className="min-w-[100px] bg-[#1E3A5F]">
                        <Save className="mr-2 h-4 w-4" />
                        Save
                    </Button>
                </div>
            </div>

            <div className="flex-1 overflow-auto bg-gray-50/50">
                <Tabs defaultValue="edit" className="w-full h-full flex flex-col">
                    <div className="px-6 border-b bg-white sticky top-0 z-10">
                        <TabsList className="bg-transparent h-12 w-full justify-start rounded-none p-0">
                            <TabsTrigger value="edit" className="rounded-none h-full px-6 data-[state=active]:border-b-2 data-[state=active]:border-[#1E3A5F] data-[state=active]:text-[#1E3A5F] data-[state=active]:shadow-none">Editor</TabsTrigger>
                            <TabsTrigger value="preview" className="rounded-none h-full px-6 data-[state=active]:border-b-2 data-[state=active]:border-[#1E3A5F] data-[state=active]:text-[#1E3A5F] data-[state=active]:shadow-none">Preview</TabsTrigger>
                            <TabsTrigger value="settings" className="rounded-none h-full px-6 data-[state=active]:border-b-2 data-[state=active]:border-[#1E3A5F] data-[state=active]:text-[#1E3A5F] data-[state=active]:shadow-none">Settings</TabsTrigger>
                        </TabsList>
                    </div>

                    <div className="flex-1 p-6 max-w-5xl mx-auto w-full">
                        <TabsContent value="edit" className="space-y-4 mt-0 h-full">
                            <Card>
                                <CardContent className="p-4 grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label>Category</Label>
                                        <Select value={formData.category} onValueChange={(v) => handleChange('category', v)}>
                                            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="lead_nurture">Lead Nurture</SelectItem>
                                                <SelectItem value="tenant_onboarding">Tenant Onboarding</SelectItem>
                                                <SelectItem value="platform_announcement">Platform Announcement</SelectItem>
                                                <SelectItem value="marketing">Marketing</SelectItem>
                                                <SelectItem value="cold_outreach">Cold Outreach</SelectItem>
                                                <SelectItem value="appointment_reminder">Appointment Reminder</SelectItem>
                                                <SelectItem value="result_ready">Result Ready</SelectItem>
                                                <SelectItem value="welcome">Welcome</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Language</Label>
                                        <Select value={formData.language} onValueChange={(v) => handleChange('language', v)}>
                                            <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="en">English (en)</SelectItem>
                                                <SelectItem value="es">Spanish (es)</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="flex-1 flex flex-col min-h-[500px]">
                                <CardHeader className="py-3 px-4 border-b flex flex-row items-center justify-between space-y-0">
                                    <div className="space-y-1 w-full mr-4">
                                        {type === 'EMAIL' ? (
                                            <Input
                                                placeholder="Subject Line"
                                                value={formData.subject || ''}
                                                onChange={(e) => handleChange('subject', e.target.value)}
                                                className="h-8"
                                            />
                                        ) : (
                                            <Label>Message Content</Label>
                                        )}
                                    </div>
                                    <Button variant="ghost" size="xs" className="h-7 text-xs text-blue-600 bg-blue-50 hover:bg-blue-100" onClick={() => setIsAIOpen(true)}>
                                        <Mic className="h-3 w-3 mr-1" /> AI Generate
                                    </Button>
                                </CardHeader>
                                <CardContent className="p-0 flex-1">
                                    {type === 'EMAIL' ? (
                                        <div className="p-0 h-full">
                                            <EmailEditor
                                                content={formData.content}
                                                onChange={(html) => handleChange('content', html)}
                                            />
                                        </div>
                                    ) : type === 'WHATSAPP' ? (
                                        <div className="p-4">
                                            <WhatsAppEditor
                                                content={formData.content}
                                                metadata={formData.metadata}
                                                onChange={handleChange}
                                            />
                                        </div>
                                    ) : (
                                        <Textarea
                                            className="min-h-[400px] border-0 focus-visible:ring-0 resize-none p-4 font-mono text-sm"
                                            placeholder="Type your message content here..."
                                            value={formData.content}
                                            onChange={(e) => handleChange('content', e.target.value)}
                                        />
                                    )}
                                </CardContent>
                            </Card>
                        </TabsContent>

                        <TabsContent value="preview" className="mt-0 h-full">
                            <div className="flex justify-center p-8 h-full">
                                {type === 'EMAIL' ? (
                                    <div className="bg-white shadow-lg rounded-lg w-full max-w-2xl overflow-hidden border">
                                        <div className="bg-gray-50 px-4 py-3 border-b text-sm text-muted-foreground flex justify-between">
                                            <span>Subject: {formData.subject || '(No Subject)'}</span>
                                            <span>To: John Doe &lt;john@example.com&gt;</span>
                                        </div>
                                        <div
                                            className="p-8 prose prose-sm max-w-none"
                                            dangerouslySetInnerHTML={{ __html: formData.content || '<p class="text-muted-foreground italic">No content</p>' }}
                                        />
                                    </div>
                                ) : (
                                    <div className="bg-white p-4 shadow rounded max-w-sm w-full border relative">
                                        <div className="bg-green-500 h-12 -mx-4 -mt-4 mb-4 rounded-t flex items-center px-4 text-white font-medium">
                                            WhatsApp Business
                                        </div>
                                        {formData.metadata?.headerType === 'IMAGE' && formData.metadata.headerUrl && (
                                            <img src={formData.metadata.headerUrl} alt="Header" className="w-full h-40 object-cover rounded mb-2" />
                                        )}
                                        {formData.metadata?.headerType === 'TEXT' && (
                                            <div className="font-bold mb-2">{formData.metadata.headerText}</div>
                                        )}
                                        <p className="whitespace-pre-wrap text-sm bg-gray-50 p-2 rounded">{formData.content || "Empty"}</p>

                                        {formData.metadata?.footerText && (
                                            <div className="text-xs text-muted-foreground mt-2 pt-2 border-t">
                                                {formData.metadata.footerText}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </TabsContent>

                        <TabsContent value="settings" className="mt-0 space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Template Settings</CardTitle>
                                    <CardDescription>General configuration for this template</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Description (Internal)</Label>
                                        <Textarea
                                            placeholder="Describe when this template should be used..."
                                            value={formData.description || ''}
                                            onChange={(e) => handleChange('description', e.target.value)}
                                            className="min-h-[100px]"
                                        />
                                    </div>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Metadata</CardTitle>
                                    <CardDescription>Advanced configuration</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <Label>Created At</Label>
                                            <Input disabled value={template.createdAt ? new Date(template.createdAt).toLocaleString() : 'New'} />
                                        </div>
                                        <div className="space-y-2">
                                            <Label>Variable Count</Label>
                                            <Input disabled value={formData.variables?.length || 0} />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </TabsContent>
                    </div>
                </Tabs>

                <AIGenerateDialog
                    open={isAIOpen}
                    onOpenChange={setIsAIOpen}
                    onGenerate={handleAIGenerate}
                    onApply={handleAIApply}
                    context={formData}
                />
            </div>
        </div>
    )
}
