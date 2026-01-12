"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
    Input,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Textarea,
    Checkbox,
    toast,
} from "@healthai/ui"
import { Loader2, Plus, Edit } from "lucide-react"

const labTestSchema = z.object({
    code: z.string().min(2, "Code is required"),
    name: z.string().min(2, "Name is required"),
    category: z.string().min(1, "Category is required"),
    description: z.string().min(10, "Description is required"),
    price: z.coerce.number().min(0, "Price must be positive"),
    turnaroundTime: z.coerce.number().min(1, "TAT is required"),
    durationMinutes: z.coerce.number().min(5, "Duration is required"),
    sampleType: z.string().min(1, "Sample type is required"),
    unit: z.string().optional(),
    normalRange: z.string().optional(),
    requiresFasting: z.boolean().default(false),
    instructions: z.string().optional(),
})

type LabTestFormValues = z.infer<typeof labTestSchema>

interface LabTestFormProps {
    initialData?: any // Replace with proper LabTest type if available
    onSuccess: () => void
    trigger?: React.ReactNode
}

export function LabTestForm({ initialData, onSuccess, trigger }: LabTestFormProps) {
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)

    const form = useForm<LabTestFormValues>({
        // @ts-ignore
        resolver: zodResolver(labTestSchema),
        defaultValues: initialData ? {
            ...initialData,
            price: initialData.price,
            turnaroundTime: initialData.turnaround,
            durationMinutes: initialData.durationMinutes || 15,
        } : {
            code: "",
            name: "",
            category: "",
            description: "",
            price: 0,
            turnaroundTime: 24,
            durationMinutes: 15,
            sampleType: "Blood",
            requiresFasting: false,
            instructions: "",
        },
    })

    const onSubmit = async (values: LabTestFormValues) => {
        setIsLoading(true)
        try {
            const url = initialData
                ? `/api/laboratory/tests/${initialData.id}`
                : "/api/laboratory/tests"

            const method = initialData ? "PUT" : "POST"

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || "Failed to save lab test")
            }

            toast({
                title: initialData ? "Lab test updated" : "Lab test created",
                description: "The test details have been saved successfully."
            })
            setOpen(false)
            form.reset()
            onSuccess()
        } catch (error: any) {
            console.error(error)
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive"
            })
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Add Test
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>{initialData ? "Edit Lab Test" : "Add New Lab Test"}</DialogTitle>
                    <DialogDescription>
                        Configure the details, pricing, and requirements for this diagnostic test.
                    </DialogDescription>
                </DialogHeader>

                <Form {...(form as any)}>
                    <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="code"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Test Code</FormLabel>
                                        <FormControl>
                                            <Input placeholder="CBC" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="name"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Test Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Complete Blood Count" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="category"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Category</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select category" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="hematology">Hematology</SelectItem>
                                                <SelectItem value="biochemistry">Biochemistry</SelectItem>
                                                <SelectItem value="microbiology">Microbiology</SelectItem>
                                                <SelectItem value="serology">Serology</SelectItem>
                                                <SelectItem value="radiology">Radiology</SelectItem>
                                                <SelectItem value="pathology">Pathology</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="sampleType"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Sample Type</FormLabel>
                                        <FormControl>
                                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                                <FormControl>
                                                    <SelectTrigger>
                                                        <SelectValue placeholder="Select Sample" />
                                                    </SelectTrigger>
                                                </FormControl>
                                                <SelectContent>
                                                    <SelectItem value="Blood">Blood</SelectItem>
                                                    <SelectItem value="Urine">Urine</SelectItem>
                                                    <SelectItem value="Stool">Stool</SelectItem>
                                                    <SelectItem value="Sputum">Sputum</SelectItem>
                                                    <SelectItem value="Swab">Swab</SelectItem>
                                                    <SelectItem value="Tissue">Tissue</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control as any}
                            name="description"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Description</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Detailed description of the test..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control as any}
                                name="price"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Price</FormLabel>
                                        <FormControl>
                                            <Input type="number" step="0.01" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="turnaroundTime"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Turnaround (Hours)</FormLabel>
                                        <FormControl>
                                            <Input type="number" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="durationMinutes"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Avg Duration (Mins)</FormLabel>
                                        <FormControl>
                                            <Input type="number" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="normalRange"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Normal Range (Optional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. 10-20" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="unit"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Unit (Optional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="e.g. mg/dL" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control as any}
                            name="requiresFasting"
                            render={({ field }) => (
                                <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4">
                                    <FormControl>
                                        <Checkbox
                                            checked={field.value}
                                            onCheckedChange={field.onChange}
                                        />
                                    </FormControl>
                                    <div className="space-y-1 leading-none">
                                        <FormLabel>
                                            Requires Fasting
                                        </FormLabel>
                                        <DialogDescription>
                                            Check if the patient needs to fast before this test.
                                        </DialogDescription>
                                    </div>
                                </FormItem>
                            )}
                        />

                        <FormField
                            control={form.control as any}
                            name="instructions"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Patient Instructions</FormLabel>
                                    <FormControl>
                                        <Textarea placeholder="Specific instructions for the patient..." {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <div className="flex justify-end space-x-2 pt-4">
                            <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                {initialData ? "Update Test" : "Create Test"}
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
