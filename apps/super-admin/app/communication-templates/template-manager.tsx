"use client"

import { useState } from "react"
import useSWR, { mutate } from "swr"
import {
    useToast,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@healthai/ui"
import { Loader2, Plus } from "lucide-react"
import { TemplateListSidebar } from "../../components/communication-templates/template-list-sidebar"
import { TemplateEditorPanel } from "../../components/communication-templates/template-editor-panel"

const fetcher = (url: string) => fetch(url).then(r => r.json())

export function CommunicationTemplateManager() {
    // UI State
    const [activeTab, setActiveTab] = useState("EMAIL")
    const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null)
    const [isCreating, setIsCreating] = useState(false)
    const [isSubmitting, setIsSubmitting] = useState(false)

    // Delete State
    const [templateToDelete, setTemplateToDelete] = useState<string | null>(null)
    const [isDeleting, setIsDeleting] = useState(false)

    // Pagination State
    const [page, setPage] = useState(1)
    const [pageSize, setPageSize] = useState(10)

    const { toast } = useToast()

    // Fetch Data
    const { data, error, isLoading } = useSWR(
        `/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`,
        fetcher,
        {
            keepPreviousData: true
        }
    )

    const templates = data?.templates || []
    const total = data?.total || 0
    const totalPages = data?.totalPages || 0

    // Handlers
    const handleTabChange = (val: string) => {
        setActiveTab(val)
        setPage(1)
        setSelectedTemplateId(null)
        setIsCreating(false)
    }

    const handleSelectTemplate = (id: string) => {
        setIsCreating(false)
        setSelectedTemplateId(id)
    }

    const handleStartCreate = () => {
        setSelectedTemplateId(null)
        setIsCreating(true)
    }

    const handleSave = async (formData: any) => {
        setIsSubmitting(true)
        try {
            const isUpdate = !!selectedTemplateId && !isCreating
            const url = isUpdate
                ? `/api/communication-templates/${selectedTemplateId}`
                : '/api/communication-templates'
            const method = isUpdate ? 'PATCH' : 'POST'

            const payload = {
                ...formData,
                type: activeTab // Ensure type matches active tab for new items
            }

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            })

            if (!res.ok) throw new Error('Failed to save')

            toast({ title: "Success", description: "Template saved successfully." })

            // Refetch list
            mutate(`/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`).then(() => {
                if (!isUpdate) {
                    // If created, we might want to select it, or just reset creation state
                    setIsCreating(false)
                    // Ideally we'd get the new ID and select it, but for now just going back to list state
                }
            })

        } catch (e) {
            toast({ title: "Error", description: "Failed to save template.", variant: "destructive" })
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

            if (selectedTemplateId === templateToDelete) {
                setSelectedTemplateId(null)
            }

            setTemplateToDelete(null)
            mutate(`/api/communication-templates?type=${activeTab}&page=${page}&pageSize=${pageSize}`)
        } catch (e) {
            toast({ title: "Error", description: "Failed to delete template.", variant: "destructive" })
        } finally {
            setIsDeleting(false)
        }
    }

    // Determine what to show in editor panel
    const selectedTemplate = templates.find((t: any) => t.id === selectedTemplateId)

    return (
        <div className="flex h-[calc(100vh-65px)] overflow-hidden">
            {/* Left Sidebar */}
            <TemplateListSidebar
                templates={templates}
                activeTab={activeTab}
                onTabChange={handleTabChange}
                selectedId={isCreating ? null : selectedTemplateId}
                onSelect={handleSelectTemplate}
                onCreate={handleStartCreate}
                isLoading={isLoading}
                page={page}
                totalPages={totalPages}
                pageSize={pageSize}
                total={total}
                onPageChange={setPage}
                onPageSizeChange={setPageSize}
            />

            {/* Right Editor Panel */}
            <div className="flex-1 overflow-hidden h-full">
                {(selectedTemplateId || isCreating) ? (
                    <TemplateEditorPanel
                        template={isCreating ? { type: activeTab } : selectedTemplate}
                        activeType={activeTab}
                        onSave={handleSave}
                        onDelete={(id) => setTemplateToDelete(id)}
                        isSubmitting={isSubmitting}
                    />
                ) : (
                    <div className="flex flex-col items-center justify-center h-full text-muted-foreground bg-muted/10">
                        <div className="p-8 text-center">
                            <h3 className="text-xl font-semibold mb-2">Welcome to Communication Templates</h3>
                            <p className="max-w-md mx-auto text-sm text-muted-foreground mb-6">
                                Select a template from the list to edit, or create a new one to get started.
                                Support available for Email, SMS, WhatsApp, and Voice.
                            </p>
                            <button
                                onClick={handleStartCreate}
                                className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-[#1E3A5F] text-white hover:bg-[#1E3A5F]/90 h-10 px-4 py-2"
                            >
                                <Plus className="mr-2 h-4 w-4" />
                                Create First Template
                            </button>
                        </div>
                    </div>
                )}
            </div>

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
