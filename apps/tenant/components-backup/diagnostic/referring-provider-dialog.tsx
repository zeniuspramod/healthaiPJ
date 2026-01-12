"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogFooter,
    Button,
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
    Input,
    toast,
} from "@healthai/ui"
import { Loader2, UserPlus } from "lucide-react"

const providerSchema = z.object({
    name: z.string().min(2, "Name is required"),
    clinicName: z.string().optional(),
    phone: z.string().optional(),
    email: z.string().email("Invalid email").optional().or(z.literal("")),
    address: z.string().optional(),
})

type ProviderFormValues = z.infer<typeof providerSchema>

interface ReferringProviderDialogProps {
    onSuccess: (provider: any) => void
    trigger?: React.ReactNode
}

export function ReferringProviderDialog({ onSuccess, trigger }: ReferringProviderDialogProps) {
    const [open, setOpen] = useState(false)
    const [isLoading, setIsLoading] = useState(false)

    const form = useForm<ProviderFormValues>({
        // @ts-ignore
        resolver: zodResolver(providerSchema),
        defaultValues: {
            name: "",
            clinicName: "",
            phone: "",
            email: "",
            address: "",
        },
    })

    const onSubmit = async (values: ProviderFormValues) => {
        setIsLoading(true)
        try {
            const response = await fetch("/api/referrals/providers", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(values),
            })

            if (!response.ok) {
                const error = await response.json()
                throw new Error(error.error || "Failed to create provider")
            }

            const newProvider = await response.json()

            toast({
                title: "Provider Created",
                description: `${newProvider.name} has been added successfully.`
            })

            setOpen(false)
            form.reset()
            onSuccess(newProvider)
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
                    <Button variant="outline" size="sm">
                        <UserPlus className="mr-2 h-4 w-4" />
                        Add New Doctor
                    </Button>
                )}
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Add Referring Provider</DialogTitle>
                    <DialogDescription>
                        Register a new external doctor or clinic for referrals.
                    </DialogDescription>
                </DialogHeader>
                <Form {...(form as any)}>
                    <form onSubmit={form.handleSubmit(onSubmit as any)} className="space-y-4">
                        <FormField
                            control={form.control as any}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Provider Name *</FormLabel>
                                    <FormControl>
                                        <Input placeholder="Dr. John Doe" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control as any}
                            name="clinicName"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Clinic / Hospital Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="City Care Clinic" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control as any}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Phone</FormLabel>
                                        <FormControl>
                                            <Input placeholder="+1 234..." {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control as any}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email</FormLabel>
                                        <FormControl>
                                            <Input placeholder="doctor@example.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>
                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Create Provider
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
