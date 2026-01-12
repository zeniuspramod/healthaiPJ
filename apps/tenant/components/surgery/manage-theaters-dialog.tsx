"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { Loader2, Plus, Pencil, Trash2, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@healthai/ui"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@healthai/ui"
import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@healthai/ui"
import { Input } from "@healthai/ui"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@healthai/ui"
import { Badge } from "@healthai/ui"
import { ScrollArea } from "@healthai/ui"

import {
    createOperationTheaterSchema,
    CreateOperationTheaterInput,
} from "@/lib/validations/operation-theater"
import {
    useOperationTheaters,
    createOperationTheater,
    updateOperationTheater,
    deleteOperationTheater,
} from "@/lib/hooks/use-operation-theaters"

interface ManageTheatersDialogProps {
    trigger?: React.ReactNode
}

export function ManageTheatersDialog({ trigger }: ManageTheatersDialogProps) {
    const [open, setOpen] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [selectedTheater, setSelectedTheater] = useState<any>(null)
    const [isSubmitting, setIsSubmitting] = useState(false)

    const { theaters, isLoading, mutate } = useOperationTheaters()

    const form = useForm({
        resolver: zodResolver(createOperationTheaterSchema),
        defaultValues: {
            name: "",
            location: "",
            status: "available",
            capacity: 1,
            specialization: "",
            equipment: [],
        },
    })

    const resetForm = () => {
        form.reset({
            name: "",
            location: "",
            status: "available",
            capacity: 1,
            specialization: "",
            equipment: [],
        })
        setIsEditing(false)
        setSelectedTheater(null)
    }

    const handleEdit = (theater: any) => {
        setIsEditing(true)
        setSelectedTheater(theater)
        form.reset({
            name: theater.name,
            location: theater.location,
            status: theater.status as any,
            capacity: theater.capacity,
            specialization: theater.specialization || "",
            equipment: theater.equipment || [],
        })
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this operation theater?")) return

        try {
            await deleteOperationTheater(id)
            toast.success("Operation theater deleted successfully")
            mutate()
        } catch (error) {
            toast.error("Failed to delete operation theater")
            console.error(error)
        }
    }

    const onSubmit = async (data: CreateOperationTheaterInput) => {
        try {
            setIsSubmitting(true)
            if (isEditing && selectedTheater) {
                await updateOperationTheater(selectedTheater.id, data)
                toast.success("Operation theater updated successfully")
            } else {
                await createOperationTheater(data)
                toast.success("Operation theater created successfully")
            }
            mutate()
            resetForm()
        } catch (error) {
            toast.error(isEditing ? "Failed to update operation theater" : "Failed to create operation theater")
            console.error(error)
        } finally {
            setIsSubmitting(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={(val) => {
            setOpen(val)
            if (!val) resetForm()
        }}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button variant="outline">
                        Manage Theaters
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-4xl h-[80vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Manage Operation Theaters</DialogTitle>
                    <DialogDescription>
                        Add, edit, or remove operation theaters and manage their details.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-1 gap-6 overflow-hidden pt-4">
                    {/* List Section */}
                    <div className="flex-1 flex flex-col min-w-0 border rounded-md">
                        <div className="p-4 border-b bg-muted/30 flex justify-between items-center">
                            <h3 className="font-semibold">Theaters List</h3>
                            <Button size="sm" onClick={resetForm} variant={!isEditing ? "secondary" : "ghost"}>
                                <Plus className="h-4 w-4 mr-2" />
                                Add New
                            </Button>
                        </div>
                        <ScrollArea className="flex-1">
                            {isLoading ? (
                                <div className="flex items-center justify-center p-8">
                                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                                </div>
                            ) : theaters?.length === 0 ? (
                                <div className="text-center p-8 text-muted-foreground">
                                    No operation theaters found.
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Name</TableHead>
                                            <TableHead>Status</TableHead>
                                            <TableHead className="w-[100px]">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {theaters?.map((theater: any) => (
                                            <TableRow key={theater.id} className={selectedTheater?.id === theater.id ? "bg-muted/50" : ""}>
                                                <TableCell>
                                                    <div className="font-medium">{theater.name}</div>
                                                    <div className="text-xs text-muted-foreground">{theater.location}</div>
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant="outline" className="capitalize">
                                                        {theater.status}
                                                    </Badge>
                                                </TableCell>
                                                <TableCell>
                                                    <div className="flex items-center gap-2">
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8"
                                                            onClick={() => handleEdit(theater)}
                                                        >
                                                            <Pencil className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="icon"
                                                            className="h-8 w-8 text-destructive hover:text-destructive"
                                                            onClick={() => handleDelete(theater.id)}
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </ScrollArea>
                    </div>

                    {/* Form Section */}
                    <div className="w-[350px] border rounded-md p-4 flex flex-col overflow-y-auto">
                        <div className="mb-4 flex items-center justify-between">
                            <h3 className="font-semibold">
                                {isEditing ? "Edit Theater" : "Add New Theater"}
                            </h3>
                            {isEditing && (
                                <Button variant="ghost" size="icon" onClick={resetForm} className="h-6 w-6">
                                    <X className="h-4 w-4" />
                                </Button>
                            )}
                        </div>

                        <Form {...form}>
                            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="OT-1" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="location"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Location</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Floor 1, Block A" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="status"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Status</FormLabel>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select status" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="available">Available</SelectItem>
                                                    <SelectItem value="occupied">Occupied</SelectItem>
                                                    <SelectItem value="maintenance">Maintenance</SelectItem>
                                                    <SelectItem value="out-of-service">Out of Service</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="capacity"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Capacity</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="number"
                                                    min={1}
                                                    {...field}
                                                    onChange={(e) => field.onChange(parseInt(e.target.value))}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="specialization"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Specialization (Optional)</FormLabel>
                                            <FormControl>
                                                <Input placeholder="e.g. Cardiac, Orthopedic" {...field} value={field.value || ""} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <Button type="submit" className="w-full" disabled={isSubmitting}>
                                    {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {isEditing ? "Update Theater" : "Create Theater"}
                                </Button>
                            </form>
                        </Form>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}
