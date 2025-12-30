"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button } from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { Bell, Plus, Edit, Trash2, Calendar } from "lucide-react"
import { formatDateTime } from "@/lib/utils/date-utils"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Input } from "@healthai/ui"
import { Label } from "@healthai/ui"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Textarea } from "@healthai/ui"
import { toast } from "sonner"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@healthai/ui"

interface Reminder {
    id: string
    title: string
    description?: string
    type: string
    priority: string
    channel: string
    recurrence?: string
    dueDate: string
    status: string
}

interface ReminderListProps {
    patientId: string
    embedded?: boolean
}

export function ReminderList({ patientId, embedded = false }: ReminderListProps) {
    const [reminders, setReminders] = useState<Reminder[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
    const [selectedReminder, setSelectedReminder] = useState<Reminder | null>(null)
    const [deleting, setDeleting] = useState(false)
    const [formData, setFormData] = useState({
        title: "",
        description: "",
        type: "medication",
        priority: "medium",
        channel: "in-app",
        recurrence: "none",
        dueDate: "",
        dueTime: ""
    })

    const fetchReminders = async () => {
        try {
            const response = await fetch(`/api/reminders?patientId=${patientId}`)
            if (response.ok) {
                const data = await response.json()
                setReminders(data)
            }
        } catch (error) {
            console.error("Failed to fetch reminders", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchReminders()
    }, [patientId])

    const resetForm = () => {
        setFormData({
            title: "",
            description: "",
            type: "medication",
            priority: "medium",
            channel: "in-app",
            recurrence: "none",
            dueDate: "",
            dueTime: ""
        })
    }

    const handleCreateReminder = async () => {
        try {
            const dateTime = new Date(`${formData.dueDate}T${formData.dueTime || '09:00'}`)

            const response = await fetch("/api/reminders", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    patientId,
                    title: formData.title,
                    description: formData.description,
                    type: formData.type,
                    priority: formData.priority,
                    channel: formData.channel,
                    recurrence: formData.recurrence === "none" ? null : formData.recurrence,
                    dueDate: dateTime.toISOString()
                })
            })

            if (response.ok) {
                toast.success("Reminder created")
                setIsDialogOpen(false)
                fetchReminders()
                resetForm()
            } else {
                toast.error("Failed to create reminder")
            }
        } catch (error) {
            toast.error("Error creating reminder")
        }
    }

    const handleEdit = (reminder: Reminder) => {
        setSelectedReminder(reminder)
        const date = new Date(reminder.dueDate)
        setFormData({
            title: reminder.title,
            description: reminder.description || "",
            type: reminder.type,
            priority: reminder.priority,
            channel: reminder.channel,
            recurrence: reminder.recurrence || "none",
            dueDate: date.toISOString().split('T')[0],
            dueTime: date.toTimeString().slice(0, 5)
        })
        setIsEditDialogOpen(true)
    }

    const handleUpdateReminder = async () => {
        if (!selectedReminder) return

        try {
            const dateTime = new Date(`${formData.dueDate}T${formData.dueTime || '09:00'}`)

            const response = await fetch(`/api/reminders?id=${selectedReminder.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    title: formData.title,
                    description: formData.description,
                    type: formData.type,
                    priority: formData.priority,
                    channel: formData.channel,
                    recurrence: formData.recurrence === "none" ? null : formData.recurrence,
                    dueDate: dateTime.toISOString()
                })
            })

            if (response.ok) {
                toast.success("Reminder updated")
                setIsEditDialogOpen(false)
                setSelectedReminder(null)
                fetchReminders()
                resetForm()
            } else {
                toast.error("Failed to update reminder")
            }
        } catch (error) {
            toast.error("Error updating reminder")
        }
    }

    const handleDeleteClick = (reminder: Reminder) => {
        setSelectedReminder(reminder)
        setIsDeleteDialogOpen(true)
    }

    const handleDeleteConfirm = async () => {
        if (!selectedReminder) return

        setDeleting(true)
        try {
            const response = await fetch(`/api/reminders?id=${selectedReminder.id}`, {
                method: "DELETE"
            })

            if (response.ok) {
                toast.success("Reminder deleted")
                setIsDeleteDialogOpen(false)
                setSelectedReminder(null)
                fetchReminders()
            } else {
                toast.error("Failed to delete reminder")
            }
        } catch (error) {
            toast.error("Error deleting reminder")
        } finally {
            setDeleting(false)
        }
    }

    const getPriorityColor = (priority: string) => {
        switch (priority) {
            case "high": return "bg-red-100 text-red-800"
            case "medium": return "bg-yellow-100 text-yellow-800"
            case "low": return "bg-green-100 text-green-800"
            default: return "bg-gray-100 text-gray-800"
        }
    }

    const renderForm = () => (
        <div className="grid gap-4 py-4">
            <div className="grid gap-2">
                <Label>Title</Label>
                <Input
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="Take medication..."
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label>Type</Label>
                    <Select
                        value={formData.type}
                        onValueChange={(val) => setFormData({ ...formData, type: val })}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="medication">Medication</SelectItem>
                            <SelectItem value="appointment">Appointment</SelectItem>
                            <SelectItem value="vaccination">Vaccination</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                    <Label>Priority</Label>
                    <Select
                        value={formData.priority}
                        onValueChange={(val) => setFormData({ ...formData, priority: val })}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label>Date</Label>
                    <Input
                        type="date"
                        value={formData.dueDate}
                        onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                    />
                </div>
                <div className="grid gap-2">
                    <Label>Time</Label>
                    <Input
                        type="time"
                        value={formData.dueTime}
                        onChange={(e) => setFormData({ ...formData, dueTime: e.target.value })}
                    />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                    <Label>Channel</Label>
                    <Select
                        value={formData.channel}
                        onValueChange={(val) => setFormData({ ...formData, channel: val })}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="in-app">In-App</SelectItem>
                            <SelectItem value="email">Email</SelectItem>
                            <SelectItem value="sms">SMS</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
                <div className="grid gap-2">
                    <Label>Recurrence</Label>
                    <Select
                        value={formData.recurrence}
                        onValueChange={(val) => setFormData({ ...formData, recurrence: val })}
                    >
                        <SelectTrigger>
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">None</SelectItem>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="weekly">Weekly</SelectItem>
                            <SelectItem value="monthly">Monthly</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
            <div className="grid gap-2">
                <Label>Description</Label>
                <Textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Additional details..."
                />
            </div>
        </div>
    )

    const Wrapper = embedded ? "div" : Card
    const wrapperProps = embedded ? { className: "space-y-4" } : {}

    return (
        <>
            <Wrapper {...wrapperProps}>
                <div className={`flex flex-row items-center justify-between ${embedded ? 'mb-4' : 'p-6 pb-2'}`}>
                    {!embedded && (
                        <h3 className="text-base font-medium flex items-center gap-2">
                            <Bell className="h-4 w-4" />
                            Reminders
                        </h3>
                    )}
                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button variant="outline" size="sm" className={embedded ? "w-full" : ""}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add Reminder
                            </Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader>
                                <DialogTitle>Create New Reminder</DialogTitle>
                            </DialogHeader>
                            {renderForm()}
                            <Button onClick={handleCreateReminder}>Create Reminder</Button>
                        </DialogContent>
                    </Dialog>
                </div>

                <div className={embedded ? "" : "p-6 pt-0"}>
                    {loading ? (
                        <div className="text-center py-4">Loading reminders...</div>
                    ) : reminders.length > 0 ? (
                        <div className="space-y-4">
                            {reminders.map((reminder) => (
                                <div key={reminder.id} className="flex items-start justify-between p-3 border rounded-lg bg-slate-50">
                                    <div className="flex items-start gap-3 flex-1">
                                        <div className={`p-2 rounded-full ${getPriorityColor(reminder.priority)}`}>
                                            <Bell className="h-4 w-4" />
                                        </div>
                                        <div className="flex-1">
                                            <div className="font-medium">{reminder.title}</div>
                                            <div className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                                                <Calendar className="h-3 w-3" />
                                                {formatDateTime(new Date(reminder.dueDate))}
                                                {reminder.recurrence && (
                                                    <Badge variant="outline" className="text-xs ml-2">
                                                        {reminder.recurrence}
                                                    </Badge>
                                                )}
                                            </div>
                                            {reminder.description && (
                                                <div className="text-sm text-muted-foreground mt-1">
                                                    {reminder.description}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex gap-2 items-center">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleEdit(reminder)}
                                        >
                                            <Edit className="h-4 w-4" />
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleDeleteClick(reminder)}
                                        >
                                            <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                        <Badge variant="secondary" className="capitalize">
                                            {reminder.status}
                                        </Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 text-muted-foreground">
                            <Bell className="h-12 w-12 mx-auto mb-3 opacity-20" />
                            <p>No active reminders</p>
                        </div>
                    )}
                </div>
            </Wrapper>

            {/* Edit Reminder Dialog */}
            <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Edit Reminder</DialogTitle>
                    </DialogHeader>
                    {renderForm()}
                    <Button onClick={handleUpdateReminder}>Update Reminder</Button>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Reminder</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete the reminder "{selectedReminder?.title}"?
                            This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDeleteConfirm}
                            disabled={deleting}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                            {deleting ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    )
}

