"use client"

import { useState } from "react"
import useSWR, { mutate } from "swr"
import {
    Tabs,
    TabsList,
    TabsTrigger,
    Button,
    useToast,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    Pagination,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@healthai/ui"
import { Plus, Loader2 } from "lucide-react"
import { TemplateList } from "../../components/communication-templates/template-list"
import { TemplateForm } from "../../components/communication-templates/template-form"

// Extended fetcher to handle return types
const fetcher = (url: string) => fetch(url).then(r => r.json())

export function CommunicationTemplateManager() {
    const [activeTab, setActiveTab] = useState("EMAIL")
    const [isCreateOpen, setIsCreateOpen] = useState(false)
    const [editingTemplate, setEditingTemplate] = useState<any | null>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [templateToDelete, setTemplateToDelete] = useState<any | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    // Pagination state
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const { toast } = useToast()

    // Fetch templates based on active tab and pagination
    const { data, error, isLoading } = useSWR(
        `/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`,
        fetcher,
        {
            keepPreviousData: true
        }
    )

    // Derived state from API response
    const templates = data?.templates || []
    const total = data?.total || 0
    const totalPages = data?.totalPages || 0

    const handleTabChange = (val: string) => {
        setActiveTab(val)
        setPage(1) // Reset to first page on tab change
    }

    const handleCreate = async (data: any) => {
        setIsSubmitting(true)
        try {
            const res = await fetch('/api/communication-templates', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })

            if (!res.ok) throw new Error('Failed to create')

            toast({ title: "Success", description: "Template created successfully." })
            setIsCreateOpen(false)
            mutate(`/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`)
        } catch (e) {
            toast({ title: "Error", description: "Failed to create template.", variant: "destructive" })
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleUpdate = async (data: any) => {
        setIsSubmitting(true)
        try {
            const res = await fetch(`/api/communication-templates/${editingTemplate.id}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(data)
            })

            if (!res.ok) throw new Error('Failed to update')

            toast({ title: "Success", description: "Template updated successfully." })
            setEditingTemplate(null)
            mutate(`/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`)
        } catch (e) {
            toast({ title: "Error", description: "Failed to update template.", variant: "destructive" })
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleDeleteConfirm = async () => {
        if (!templateToDelete) return

        setIsDeleting(true)
        try {
            const res = await fetch(`/api/communication-templates/${templateToDelete}`, {
                method: 'DELETE'
            })

            if (!res.ok) throw new Error('Failed to delete')

            toast({ title: "Success", description: "Template deleted successfully." })
            setTemplateToDelete(null)
            mutate(`/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`)
        } catch (e) {
            toast({ title: "Error", description: "Failed to delete template.", variant: "destructive" })
        } finally {
            setIsDeleting(false)
        }
    }

    const openCreateDialog = () => {
        setEditingTemplate(null)
        setIsCreateOpen(true)
    }

    const openEditDialog = (template: any) => {
        setEditingTemplate(template)
        setIsCreateOpen(true)
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-[#1E3A5F]">Communication Templates</h1>
                    <p className="text-muted-foreground">
                        Manage templates for automated communications across all channels.
                    </p>
                </div>
                <Button onClick={openCreateDialog} className="bg-[#FF6B35] hover:bg-[#FF6B35]/90">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Template
                </Button>
            </div>

            <Card>
                <CardContent className="pt-6">
                    <Tabs value={activeTab} onValueChange={handleTabChange}>
                        <TabsList>
                            <TabsTrigger value="EMAIL">Email</TabsTrigger>
                            <TabsTrigger value="SMS">SMS</TabsTrigger>
                            <TabsTrigger value="WHATSAPP">WhatsApp</TabsTrigger>
                            <TabsTrigger value="VOICE">Voice</TabsTrigger>
                        </TabsList>
                    </Tabs>
                </CardContent>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle className="text-[#1E3A5F]">Templates ({total})</CardTitle>
                </CardHeader>
                <CardContent>
                    {isLoading && !data ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-secondary" />
                        </div>
                    ) : (
                        <>
                            <div className="min-h-[200px]">
                                <TemplateList
                                    templates={templates}
                                    onEdit={openEditDialog}
                                    onDelete={(id) => setTemplateToDelete(id)}
                                />
                            </div>

                            <Pagination
                                currentPage={page}
                                totalPages={totalPages}
                                pageSize={pageSize}
                                pageSizeOptions={[10, 25, 50, 100]}
                                total={total}
                                itemName="templates"
                                onPageChange={setPage}
                                onPageSizeChange={(size) => {
                                    setPageSize(size)
                                    setPage(1)
                                }}
                                isLoading={isLoading}
                                isError={!!error}
                                error={error}
                                onRetry={() => mutate(`/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`)}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            {/* Create/Edit Dialog */}
            <Dialog
                open={isCreateOpen}
                onOpenChange={(open) => {
                    if (!open) {
                        setIsCreateOpen(false)
                        setEditingTemplate(null)
                    }
                }}
            >
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>{editingTemplate ? 'Edit Template' : 'Create New Template'}</DialogTitle>
                        <DialogDescription>
                            Configure the content and settings for this communication template.
                        </DialogDescription>
                    </DialogHeader>

                    <TemplateForm
                        initialData={editingTemplate || { type: activeTab }}
                        onSubmit={editingTemplate ? handleUpdate : handleCreate}
                        onCancel={() => setIsCreateOpen(false)}
                        isSubmitting={isSubmitting}
                    />
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={!!templateToDelete} onOpenChange={(open) => !open && setTemplateToDelete(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Template?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete this template? Using campaigns may fail if the template is removed.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            disabled={isDeleting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {isDeleting ? (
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
