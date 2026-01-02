"use client"

import React, { useState } from 'react'
import { SuperAdminLayout } from '@/components/super-admin-layout'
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
    WhatsAppTemplateCard
} from '@healthai/ui'
import { Plus, Search, Loader2, MessageSquare } from 'lucide-react'
import useSWR from 'swr'

const fetcher = (url: string) => fetch(url).then(res => res.json())

export default function WhatsAppTemplatesPage() {
    const { toast } = useToast()
    const [searchTerm, setSearchTerm] = useState('')
    const [categoryFilter, setCategoryFilter] = useState<string>('all')
    const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [selectedTemplate, setSelectedTemplate] = useState<any>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Build query string
    const queryParams = new URLSearchParams()
    if (searchTerm) queryParams.set('search', searchTerm)
    if (categoryFilter !== 'all') queryParams.set('category', categoryFilter)

    const { data: templates, error, isLoading, mutate } = useSWR(
        `/api/whatsapp-templates?${queryParams.toString()}`,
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
                description: 'WhatsApp template has been created successfully.'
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

    const openEditDialog = (template: any) => {
        setSelectedTemplate(template)
        setIsEditDialogOpen(true)
    }

    const openPreviewDialog = (template: any) => {
        setSelectedTemplate(template)
        setIsPreviewDialogOpen(true)
    }

    const openDeleteDialog = (template: any) => {
        setSelectedTemplate(template)
        setIsDeleteDialogOpen(true)
    }

    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-[#1E3A5F]">WhatsApp Templates</h1>
                        <p className="text-muted-foreground">
                            Manage global WhatsApp message templates
                        </p>
                    </div>
                    <Button
                        className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                        onClick={() => setIsCreateDialogOpen(true)}
                    >
                        <Plus className="h-4 w-4 mr-2" />
                        Create Template
                    </Button>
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
                    ) : templates?.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {templates.map((template: any) => (
                                <WhatsAppTemplateCard
                                    key={template.id}
                                    template={template}
                                    onEdit={openEditDialog}
                                    onDelete={openDeleteDialog}
                                    onPreview={openPreviewDialog}
                                    showActions
                                />
                            ))}
                        </div>
                    ) : (
                        <Card>
                            <CardContent className="text-center py-12">
                                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                                <p className="text-muted-foreground mb-2">No templates found</p>
                                <p className="text-sm text-muted-foreground mb-4">
                                    Create your first WhatsApp template to get started
                                </p>
                                <Button onClick={() => setIsCreateDialogOpen(true)}>
                                    <Plus className="h-4 w-4 mr-2" />
                                    Create Template
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>

            {/* Create Dialog */}
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Create WhatsApp Template</DialogTitle>
                    </DialogHeader>
                    <WhatsAppTemplateForm
                        onSubmit={handleCreate}
                        onCancel={() => setIsCreateDialogOpen(false)}
                        isLoading={isSubmitting}
                        showRecommended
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
                            template={selectedTemplate}
                            onSubmit={handleEdit}
                            onCancel={() => {
                                setIsEditDialogOpen(false)
                                setSelectedTemplate(null)
                            }}
                            isLoading={isSubmitting}
                            showRecommended
                        />
                    )}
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
                                header={selectedTemplate.defaultHeader}
                                body={selectedTemplate.defaultBody}
                                footer={selectedTemplate.defaultFooter}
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
                                    portal_url: 'https://portal.example.com',
                                    booking_link: 'https://book.example.com',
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
        </SuperAdminLayout>
    )
}
