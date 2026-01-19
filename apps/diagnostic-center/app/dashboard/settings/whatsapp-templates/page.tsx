"use client"

import React, { useState } from 'react'
import {
    Button,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    useToast,
    WhatsAppTemplateForm,
    WhatsAppTemplateFormData,
    WhatsAppTemplatePreview,
    WhatsAppTemplateCard,
    Badge,
    Checkbox
} from '@healthai/ui'
import { Plus, Search, Loader2, MessageSquare, Download, Eye } from 'lucide-react'
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function WhatsAppTemplatesPage() {
    const { toast } = useToast()
    const [searchTerm, setSearchTerm] = useState('')
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [isSyncDialogOpen, setIsSyncDialogOpen] = useState(false)
    const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [selectedTemplate, setSelectedTemplate] = useState<any>(null)
    const [selectedGlobalTemplates, setSelectedGlobalTemplates] = useState<string[]>([])
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Fetch tenant templates
    const queryParams = new URLSearchParams()
    if (categoryFilter !== 'all') queryParams.set('category', categoryFilter)

    const { data: templates, error, isLoading, mutate } = useSWR(
        `/api/whatsapp-templates?${queryParams.toString()}`,
        fetcher
    )

    // Fetch global templates for sync
    const { data: globalTemplates } = useSWR(
        isSyncDialogOpen ? '/api/whatsapp-templates/global' : null,
        fetcher
    )

    const handleCreate = async (data: WhatsAppTemplateFormData) => {
        setIsSubmitting(true)
        try {
            const response = await fetch('/api/whatsapp-templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to create template')
            }

            toast({
                title: 'Template created',
                description: 'Custom WhatsApp template has been created successfully.'
            })

            setIsCreateDialogOpen(false)
            mutate()
        } catch (error) {
            toast({
                title: 'Error',
                description: error instanceof Error ? error.message : 'Failed to create template',
                variant: 'destructive'
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleEdit = async (data: WhatsAppTemplateFormData) => {
        if (!selectedTemplate) return

        setIsSubmitting(true)
        try {
            const response = await fetch(`/api/whatsapp-templates/${selectedTemplate.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to update template')
            }

            toast({
                title: 'Template updated',
                description: 'WhatsApp template has been updated successfully.'
            })

            setIsEditDialogOpen(false)
            setSelectedTemplate(null)
            mutate()
        } catch (error) {
            toast({
                title: 'Error',
                description: error instanceof Error ? error.message : 'Failed to update template',
                variant: 'destructive'
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleSync = async () => {
        if (selectedGlobalTemplates.length === 0) {
            toast({
                title: 'No templates selected',
                description: 'Please select at least one template to sync',
                variant: 'destructive'
            })
            return
        }

        setIsSubmitting(true)
        try {
            const response = await fetch('/api/whatsapp-templates/sync', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ templateIds: selectedGlobalTemplates })
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to sync templates')
            }

            const result = await response.json()

            toast({
                title: 'Templates synced',
                description: `Successfully synced ${result.synced} template(s).`
            })

            setIsSyncDialogOpen(false)
            setSelectedGlobalTemplates([])
            mutate()
        } catch (error) {
            toast({
                title: 'Error',
                description: error instanceof Error ? error.message : 'Failed to sync templates',
                variant: 'destructive'
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDelete = async () => {
        if (!selectedTemplate) return

        setIsSubmitting(true)
        try {
            const response = await fetch(`/api/whatsapp-templates/${selectedTemplate.id}`, {
                method: 'DELETE'
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || 'Failed to delete template')
            }

            toast({
                title: 'Template deleted',
                description: 'WhatsApp template has been deleted successfully.'
            })

            setIsDeleteDialogOpen(false)
            setSelectedTemplate(null)
            mutate()
        } catch (error) {
            toast({
                title: 'Error',
                description: error instanceof Error ? error.message : 'Failed to delete template',
                variant: 'destructive'
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    const toggleGlobalTemplate = (templateId: string) => {
        setSelectedGlobalTemplates(prev =>
            prev.includes(templateId)
                ? prev.filter(id => id !== templateId)
                : [...prev, templateId]
        )
    }

    const handleClone = (template: any) => {
        const cloneData = {
            ...template,
            id: undefined,
            name: `${template.name} (Copy)`,
            body: template.body || template.defaultBody,
            header: template.header || template.defaultHeader,
            footer: template.footer || template.defaultFooter,
            buttons: template.buttons || template.defaultButtons,
            isCustom: true
        }
        setSelectedTemplate(cloneData)
        setIsCreateDialogOpen(true)
    }

    const filteredTemplates = Array.isArray(templates) ? templates.filter((t: any) =>
        searchTerm === '' || t.name.toLowerCase().includes(searchTerm.toLowerCase())
    ) : []

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#1E3A5F]">WhatsApp Templates</h1>
                    <p className="text-muted-foreground">
                        Manage WhatsApp message templates for your diagnostic center
                    </p>
                </div>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        onClick={() => setIsSyncDialogOpen(true)}
                    >
                        <Download className="h-4 w-4 mr-2" />
                        Sync from Global
                    </Button>
                    <Button
                        className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                        onClick={() => setIsCreateDialogOpen(true)}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Create Custom
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <Card>
                <CardHeader>
                    <CardTitle className="text-[#1E3A5F]">Filters</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search templates..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                            <SelectTrigger>
                                <SelectValue placeholder="All Categories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Categories</SelectItem>
                                <SelectItem value="appointment_reminder">Appointment Reminder</SelectItem>
                                <SelectItem value="result_ready">Result Ready</SelectItem>
                                <SelectItem value="welcome">Welcome Message</SelectItem>
                                <SelectItem value="birthday">Birthday Wishes</SelectItem>
                                <SelectItem value="payment_reminder">Payment Reminder</SelectItem>
                                <SelectItem value="preparation_instructions">Test Preparation</SelectItem>
                                <SelectItem value="report_ready">Report Ready</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
            </Card>

            {/* Templates Grid */}
            <div>
                {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                        <Loader2 className="h-8 w-8 animate-spin text-secondary" />
                    </div>
                ) : error ? (
                    <Card>
                        <CardContent className="text-center py-12">
                            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-red-600 mb-2">Failed to load templates</p>
                            <Button variant="outline" onClick={() => mutate()}>
                                Retry
                            </Button>
                        </CardContent>
                    </Card>
                ) : filteredTemplates?.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filteredTemplates.map((template: any) => (
                            <div key={template.id} className="relative h-full">
                                <WhatsAppTemplateCard
                                    template={{
                                        ...template,
                                        defaultBody: template.body,
                                        defaultHeader: template.header,
                                        defaultFooter: template.footer,
                                        isCustom: template.isCustom
                                    }}
                                    onEdit={(t) => {
                                        setSelectedTemplate(template)
                                        setIsEditDialogOpen(true)
                                    }}
                                    onDelete={(t) => {
                                        setSelectedTemplate(template)
                                        setIsDeleteDialogOpen(true)
                                    }}
                                    onPreview={(t) => {
                                        setSelectedTemplate(template)
                                        setIsPreviewDialogOpen(true)
                                    }}
                                    onClone={() => handleClone(template)}
                                    showActions={true}
                                />
                                {!template.isCustom && (
                                    <Badge className="absolute top-2 right-2 bg-blue-100 text-blue-800 z-10">
                                        Global
                                    </Badge>
                                )}
                            </div>
                        ))}
                    </div>
                ) : (
                    <Card>
                        <CardContent className="text-center py-12">
                            <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                            <p className="text-muted-foreground mb-2">No templates found</p>
                            <p className="text-sm text-muted-foreground mb-4">
                                Sync from global templates or create your own custom template
                            </p>
                            <div className="flex gap-2 justify-center">
                                <Button variant="outline" onClick={() => setIsSyncDialogOpen(true)}>
                                    <Download className="h-4 w-4 mr-2" />
                                    Sync from Global
                                </Button>
                                <Button onClick={() => setIsCreateDialogOpen(true)}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Custom
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>

            {/* Create Dialog */}
            <Dialog
                open={isCreateDialogOpen}
                onOpenChange={(open) => {
                    setIsCreateDialogOpen(open)
                    if (!open) setSelectedTemplate(null)
                }}
            >
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create Custom WhatsApp Template</DialogTitle>
                    </DialogHeader>
                    <WhatsAppTemplateForm
                        template={selectedTemplate?.id === undefined ? selectedTemplate : undefined}
                        onSubmit={handleCreate}
                        onCancel={() => {
                            setIsCreateDialogOpen(false)
                            setSelectedTemplate(null)
                        }}
                        isLoading={isSubmitting}
                        showRecommended={false}
                    />
                </DialogContent>
            </Dialog>

            {/* Edit Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Edit WhatsApp Template</DialogTitle>
                    </DialogHeader>
                    {selectedTemplate && (
                        <WhatsAppTemplateForm
                            template={{
                                ...selectedTemplate,
                                defaultBody: selectedTemplate.body,
                                defaultHeader: selectedTemplate.header,
                                defaultFooter: selectedTemplate.footer
                            }}
                            onSubmit={handleEdit}
                            onCancel={() => {
                                setIsEditDialogOpen(false)
                                setSelectedTemplate(null)
                            }}
                            isLoading={isSubmitting}
                            showRecommended={false}
                        />
                    )}
                </DialogContent>
            </Dialog>

            {/* Sync Dialog */}
            <Dialog open={isSyncDialogOpen} onOpenChange={setIsSyncDialogOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Sync from Global Templates</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <p className="text-sm text-gray-600">
                            Select templates to sync to your diagnostic center
                        </p>
                        {globalTemplates ? (
                            <div className="space-y-2 max-h-96 overflow-y-auto">
                                {globalTemplates.map((template: any) => (
                                    <div
                                        key={template.id}
                                        className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-gray-50 bg-white"
                                    >
                                        <Checkbox
                                            checked={selectedGlobalTemplates.includes(template.id)}
                                            onCheckedChange={() => toggleGlobalTemplate(template.id)}
                                            className="mt-1"
                                        />
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <h4 className="font-medium text-sm">{template.name}</h4>
                                                    {template.isRecommended && (
                                                        <Badge variant="secondary" className="text-[10px] h-5">Recommended</Badge>
                                                    )}
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-6 w-6 text-gray-400 hover:text-blue-600"
                                                    onClick={(e) => {
                                                        e.stopPropagation()
                                                        setSelectedTemplate({
                                                            ...template,
                                                            body: template.defaultBody,
                                                            header: template.defaultHeader,
                                                            footer: template.defaultFooter,
                                                            buttons: template.defaultButtons
                                                        })
                                                        setIsPreviewDialogOpen(true)
                                                    }}
                                                >
                                                    <Eye className="h-3 w-3" />
                                                </Button>
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                                                {template.description || template.defaultBody?.substring(0, 100)}...
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="flex justify-center py-8">
                                <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                            </div>
                        )}
                        <div className="flex justify-end gap-2 pt-4 border-t">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setIsSyncDialogOpen(false)
                                    setSelectedGlobalTemplates([])
                                }}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button onClick={handleSync} disabled={isSubmitting}>
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Syncing...
                                    </>
                                ) : (
                                    `Sync ${selectedGlobalTemplates.length} Template(s)`
                                )}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* Preview Dialog */}
            <Dialog open={isPreviewDialogOpen} onOpenChange={setIsPreviewDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Template Preview</DialogTitle>
                    </DialogHeader>
                    {selectedTemplate && (
                        <div className="space-y-4">
                            <div>
                                <h3 className="font-medium mb-2">{selectedTemplate.name}</h3>
                                <p className="text-sm text-gray-600 mb-4">{selectedTemplate.description}</p>
                            </div>
                            <WhatsAppTemplatePreview
                                header={selectedTemplate.header}
                                body={selectedTemplate.body}
                                footer={selectedTemplate.footer}
                                buttons={selectedTemplate.buttons}
                                variables={{
                                    patient_name: 'John Doe',
                                    appointment_date: '2026-01-15',
                                    appointment_time: '10:00 AM',
                                    doctor_name: 'Dr. Smith',
                                    test_name: 'Blood Test',
                                    clinic_phone: '(555) 123-4567',
                                    clinic_name: 'HealthAI Clinic',
                                    amount: '$50',
                                    service_name: 'Consultation',
                                    // eslint-disable-next-line no-restricted-syntax
                                    portal_url: 'https://portal.example.com',
                                    // eslint-disable-next-line no-restricted-syntax
                                    booking_link: 'https://book.example.com',
                                    // eslint-disable-next-line no-restricted-syntax
                                    payment_link: 'https://pay.example.com',
                                    patient_id: 'P12345',
                                    working_hours: '9 AM - 5 PM'
                                }}
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Template?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete "{selectedTemplate?.name}"? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSubmitting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={isSubmitting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Deleting...
                                </>
                            ) : (
                                'Delete'
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
