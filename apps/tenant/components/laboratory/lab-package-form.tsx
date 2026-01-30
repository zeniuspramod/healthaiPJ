"use client"

import { useState, useEffect } from "react"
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
    Textarea,
    toast,
    Badge,
    ScrollArea,
    Checkbox,
    Card,
} from "@healthai/ui"
import { Loader2, Plus, Package, X } from "lucide-react"
import { useTenantConfig } from "@/lib/hooks/use-tenant-config"

const labPackageSchema = z.object({
    name: z.string().min(2, "Name is required"),
    code: z.string().min(2, "Code is required"),
    description: z.string().min(10, "Description is required"),
    price: z.coerce.number().min(0, "Price must be positive"),
    testIds: z.array(z.string()).min(1, "At least one test is required"),
    active: z.boolean().default(true),
})

type LabPackageFormValues = z.infer<typeof labPackageSchema>

interface LabPackageFormProps {
    initialData?: any
    onSuccess: () => void
    trigger?: React.ReactNode
}

export function LabPackageForm({ initialData, onSuccess, trigger }: LabPackageFormProps) {
    const { formatCurrency } = useTenantConfig()
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const [availableTests, setAvailableTests] = useState<any[]>([])
    const [searchTerm, setSearchTerm] = useState("")

    const form = useForm<LabPackageFormValues>({
        // @ts-ignore
        resolver: zodResolver(labPackageSchema),
        defaultValues: initialData ? {
            name: initialData.name,
            code: initialData.code,
            description: initialData.description,
            price: initialData.price,
            testIds: initialData.tests?.map((t: any) => t.labTestId) || [],
            active: initialData.active,
        } : {
            name: "",
            code: "",
            description: "",
            price: 0,
            testIds: [],
            active: true,
        },
    })

    useEffect(() => {
        if (open) {
            fetchTests()
        }
    }, [open])

    const fetchTests = async () => {
        try {
            const response = await fetch("/api/laboratory/tests")
            if (response.ok) {
                const data = await response.json()
                setAvailableTests(data)
            }
        } catch (error) {
            console.error("Failed to fetch tests", error)
        }
    }

    const onSubmit = async (values: LabPackageFormValues) => {
        setIsLoading(true)
        try {
            const url = initialData
                ? `/api/laboratory/packages/${initialData.id}`
                : "/api/laboratory/packages"

            const method = initialData ? "PUT" : "POST"

            const response = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || "Failed to save package")
            }

            toast({
                title: initialData ? "Package updated" : "Package created",
                description: "The lab package has been saved successfully."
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

    const selectedTestIds = form.watch("testIds")
    const selectedTests = availableTests.filter(t => selectedTestIds.includes(t.id))
    const calculatedTotal = selectedTests.reduce((sum, t) => sum + (t.price || 0), 0)

    const toggleTest = (testId: string) => {
        const current = form.getValues("testIds")
        const updated = current.includes(testId)
            ? current.filter(id => id !== testId)
            : [...current, testId]
        form.setValue("testIds", updated, { shouldDirty: true, shouldValidate: true })
    }

    const filteredTests = availableTests.filter(t =>
        t.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.code.toLowerCase().includes(searchTerm.toLowerCase())
    )

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                {trigger || (
                    <Button>
                        <Plus className="mr-2 h-4 w-4" />
                        Create Package
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
                <DialogHeader>
                    <DialogTitle>{initialData ? "Edit Lab Package" : "Create Lab Package"}</DialogTitle>
                    <DialogDescription>
                        Bundle multiple tests into a single package.
                    </DialogDescription>
                </DialogHeader>

                <Form {...(form as any)}>
                    <form onSubmit={form.handleSubmit(onSubmit as any) as any}>
                        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
                            <div className="flex-1 pr-4 overflow-y-auto">
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField
                                        control={form.control as any}
                                        name="name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Package Name</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g. Executive Health Checkup" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <FormField
                                        control={form.control as any}
                                        name="code"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Package Code</FormLabel>
                                                <FormControl>
                                                    <Input placeholder="e.g. PKG-EXEC-001" {...field} />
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
                                        <FormItem className="mt-4">
                                            <FormLabel>Description</FormLabel>
                                            <FormControl>
                                                <Textarea placeholder="Describe what this package includes..." {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <div className="mt-4 grid grid-cols-2 gap-4 items-end">
                                    <FormField
                                        control={form.control as any}
                                        name="price"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Package Price</FormLabel>
                                                <FormControl>
                                                    <Input type="number" step="0.01" {...field} />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />
                                    <div className="pb-3 text-sm text-muted-foreground">
                                        Total value of tests: <span className="font-medium text-foreground">{formatCurrency(calculatedTotal)}</span>
                                    </div>
                                </div>

                                <div className="mt-6">
                                    <div className="flex items-center justify-between mb-2">
                                        <FormLabel>Select Tests</FormLabel>
                                        <Input
                                            placeholder="Search tests..."
                                            className="h-8 w-[200px]"
                                            value={searchTerm}
                                            onChange={(e) => setSearchTerm(e.target.value)}
                                        />
                                    </div>
                                    <div className="border rounded-md h-[200px] overflow-y-auto p-2 space-y-2">
                                        {filteredTests.map((test) => {
                                            const isSelected = selectedTestIds.includes(test.id)
                                            return (
                                                <div
                                                    key={test.id}
                                                    className={`flex items-center justify-between p-2 rounded-md border cursor-pointer hover:bg-muted ${isSelected ? "border-primary bg-primary/5" : "border-border"
                                                        }`}
                                                    onClick={() => toggleTest(test.id)}
                                                >
                                                    <div className="flex items-center gap-2">
                                                        <Checkbox
                                                            checked={isSelected}
                                                            onCheckedChange={(checked) => {
                                                                // Prevent double toggle from parent div click
                                                            }}
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                        <div>
                                                            <div className="font-medium text-sm">{test.name}</div>
                                                            <div className="text-xs text-muted-foreground">{test.code}</div>
                                                        </div>
                                                    </div>
                                                    <div className="text-sm font-medium">
                                                        {formatCurrency(test.price)}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                        {filteredTests.length === 0 && (
                                            <div className="text-center py-8 text-muted-foreground text-sm">
                                                No tests found
                                            </div>
                                        )}
                                    </div>
                                    <FormMessage>
                                        {form.formState.errors.testIds?.message}
                                    </FormMessage>
                                </div>

                                {selectedTests.length > 0 && (
                                    <div className="mt-4">
                                        <FormLabel>Selected Tests ({selectedTests.length})</FormLabel>
                                        <div className="flex flex-wrap gap-2 mt-2">
                                            {selectedTests.map((test) => (
                                                <Badge key={test.id} variant="secondary" className="flex items-center gap-1">
                                                    {test.name}
                                                    <X
                                                        className="h-3 w-3 cursor-pointer hover:text-destructive"
                                                        onClick={(e) => {
                                                            e.stopPropagation()
                                                            toggleTest(test.id)
                                                        }}
                                                    />
                                                </Badge>
                                            ))}
                                        </div>
                                    </div>
                                )}

                            </div>

                            <div className="flex justify-end space-x-2 pt-4 border-t">
                                <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={isLoading}>
                                    {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                    {initialData ? "Update Package" : "Create Package"}
                                </Button>
                            </div>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
