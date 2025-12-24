"use client"

import { useState, useEffect } from "react"
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    Button,
    Input,
    Label,
    Textarea,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Switch,
    useToast,
} from "@healthai/ui"
import { Loader2, Plus, Pencil } from "lucide-react"

interface LicenseTypeDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    onSuccess: () => void
    license?: {
        id: string
        key: string
        name: string
        description?: string
        category: string
        hasQuantity: boolean
        isActive: boolean
    } | null
}

export function LicenseTypeDialog({
    open,
    onOpenChange,
    onSuccess,
    license,
}: LicenseTypeDialogProps) {
    const [formData, setFormData] = useState({
        key: "",
        name: "",
        description: "",
        category: "",
        hasQuantity: false,
        isActive: true,
    })
    const [isSubmitting, setIsSubmitting] = useState(false)
    const { toast } = useToast()

    // Reset form when opening or changing mode
    useEffect(() => {
        if (open) {
            if (license) {
                setFormData({
                    key: license.key,
                    name: license.name,
                    description: license.description || "",
                    category: license.category,
                    hasQuantity: license.hasQuantity,
                    isActive: license.isActive,
                })
            } else {
                setFormData({
                    key: "",
                    name: "",
                    description: "",
                    category: "",
                    hasQuantity: false,
                    isActive: true,
                })
            }
        }
    }, [open, license])

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (!formData.key || !formData.name || !formData.category) {
            toast({
                title: "Validation Error",
                description: "Please fill in all required fields",
                variant: "destructive",
            })
            return
        }

        setIsSubmitting(true)

        try {
            const url = license
                ? `/api/licenses/catalog/${license.id}`
                : "/api/licenses/catalog"

            const method = license ? "PATCH" : "POST"

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(formData),
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.error?.message || `Failed to ${license ? 'update' : 'create'} license type`)
            }

            toast({
                title: license ? "License Type Updated" : "License Type Created",
                description: `Successfully ${license ? 'updated' : 'created'} ${formData.name}`,
            })

            onSuccess()
        } catch (error) {
            console.error(`Error ${license ? 'updating' : 'creating'} license type:`, error)
            toast({
                title: license ? "Update Failed" : "Creation Failed",
                description: error instanceof Error ? error.message : `Failed to ${license ? 'update' : 'create'} license type`,
                variant: "destructive",
            })
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2 text-[#1E3A5F]">
                        {license ? (
                            <>
                                <Pencil className="h-5 w-5 text-secondary" />
                                Edit License Type
                            </>
                        ) : (
                            <>
                                <Plus className="h-5 w-5 text-secondary" />
                                Create License Type
                            </>
                        )}
                    </DialogTitle>
                    <DialogDescription>
                        {license
                            ? "Update the details of the license type"
                            : "Add a new license type to the catalog"}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                        <Label htmlFor="key">License Key *</Label>
                        <Input
                            id="key"
                            value={formData.key}
                            onChange={(e) => setFormData({ ...formData, key: e.target.value })}
                            placeholder="e.g., inpatient, pharmacy"
                            required
                            disabled={!!license} // Key should not be editable after creation usually
                        />
                        <p className="text-xs text-muted-foreground">
                            Unique identifier for the license (lowercase, no spaces)
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="name">Display Name *</Label>
                        <Input
                            id="name"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="e.g., Inpatient Management"
                            required
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                            id="description"
                            value={formData.description}
                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                            placeholder="Describe what this license enables..."
                            rows={3}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Select
                            value={formData.category}
                            onValueChange={(value: string) => setFormData({ ...formData, category: value })}
                        >
                            <SelectTrigger id="category">
                                <SelectValue placeholder="Select a category" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="module">Module</SelectItem>
                                <SelectItem value="feature">Feature</SelectItem>
                                <SelectItem value="capacity">Capacity</SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-xs text-muted-foreground">
                            Module: Core functionality | Feature: Add-on | Capacity: Resource limits
                        </p>
                    </div>

                    <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                        <div className="space-y-0.5">
                            <Label htmlFor="hasQuantity">Quantity-based License</Label>
                            <p className="text-xs text-muted-foreground">
                                Enable if this license has quantity limits (e.g., number of beds, users)
                            </p>
                        </div>
                        <Switch
                            id="hasQuantity"
                            checked={formData.hasQuantity}
                            onCheckedChange={(checked) => setFormData({ ...formData, hasQuantity: checked })}
                        />
                    </div>

                    {license && (
                        <div className="flex items-center justify-between space-x-2 rounded-lg border p-4">
                            <div className="space-y-0.5">
                                <Label htmlFor="isActive">Active Status</Label>
                                <p className="text-xs text-muted-foreground">
                                    Disable to prevent new assignments
                                </p>
                            </div>
                            <Switch
                                id="isActive"
                                checked={formData.isActive}
                                onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                            />
                        </div>
                    )}

                    <div className="flex justify-end gap-3 pt-4">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            disabled={isSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-[#FF6B35] hover:bg-[#FF6B35]/90"
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin flex-shrink-0" />
                                    <span className="truncate">{license ? 'Updating...' : 'Creating...'}</span>
                                </>
                            ) : (
                                <span className="truncate">{license ? 'Update' : 'Create'}</span>
                            )}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    )
}
