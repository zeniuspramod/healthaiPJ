"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { Plus, Loader2 } from "lucide-react"

import { Button } from "@healthai/ui/components/button"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@healthai/ui/components/dialog"
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@healthai/ui/components/form"
import { Input } from "@healthai/ui/components/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@healthai/ui/components/select"
import { Textarea } from "@healthai/ui/components/textarea"
import { useToast } from "@healthai/ui/components/use-toast"

const leadSchema = z.object({
    organizationName: z.string().min(2, "Organization name is required"),
    contactName: z.string().min(2, "Contact name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().min(10, "Valid phone number is required"),
    type: z.string().min(1, "Type is required"),
    source: z.string().min(1, "Source is required"),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().min(1, "Country is required").default("IN"),
    interestedPlan: z.string().optional(),
    estimatedBudget: z.string().optional(),
    timeline: z.string().optional(),
    notes: z.string().optional(),
})

type LeadFormValues = z.infer<typeof leadSchema>

import { COUNTRY_STATES, COUNTRIES } from "./lead-constants"

interface PlatformLeadFormProps {
    onSuccess?: () => void
}

export function PlatformLeadForm({ onSuccess }: PlatformLeadFormProps) {
    const [open, setOpen] = useState(false)
    const [loading, setLoading] = useState(false)
    const [fetchingOptions, setFetchingOptions] = useState(true)
    const [orgTypes, setOrgTypes] = useState<any[]>([])
    const [plans, setPlans] = useState<any[]>([])
    const { toast } = useToast()

    useEffect(() => {
        if (open) {
            const fetchOptions = async () => {
                setFetchingOptions(true)
                try {
                    const [orgTypeRes, planRes] = await Promise.all([
                        fetch('/api/master/organization-types'),
                        fetch('/api/subscription-plans?pageSize=100')
                    ])

                    if (orgTypeRes.ok) {
                        const data = await orgTypeRes.json()
                        setOrgTypes(data)
                    }

                    if (planRes.ok) {
                        const data = await planRes.json()
                        setPlans(data.plans || [])
                    }
                } catch (error) {
                    console.error('Failed to fetch form options', error)
                } finally {
                    setFetchingOptions(false)
                }
            }
            fetchOptions()
        }
    }, [open])

    const form = useForm<LeadFormValues>({
        resolver: zodResolver(leadSchema as any),
        defaultValues: {
            organizationName: "",
            contactName: "",
            email: "",
            phone: "",
            type: "",
            source: "",
            city: "",
            state: "",
            country: "IN",
            interestedPlan: "",
            estimatedBudget: "",
            timeline: "",
            notes: "",
        },
    })

    const onSubmit = async (data: LeadFormValues) => {
        setLoading(true)
        try {
            const response = await fetch("/api/leads", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(data),
            })

            if (!response.ok) {
                const errorData = await response.json()
                throw new Error(errorData.error || "Failed to create lead")
            }

            toast({
                title: "Success",
                description: "Lead created successfully",
            })

            form.reset()
            setOpen(false)
            onSuccess?.()
        } catch (error) {
            console.error(error)
            toast({
                variant: "destructive",
                title: "Error",
                description: error instanceof Error ? error.message : "Failed to create lead",
            })
        } finally {
            setLoading(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Add Lead
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Add New Lead</DialogTitle>
                    <DialogDescription>
                        Manually add a new prospect to the platform.
                    </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="organizationName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Organization Name *</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Apollo Diagnostics" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="contactName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Contact Person *</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Dr. Smith" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="email"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Email *</FormLabel>
                                        <FormControl>
                                            <Input placeholder="contact@example.com" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Phone *</FormLabel>
                                        <FormControl>
                                            <Input placeholder="+91 98765 43210" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="type"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Organization Type *</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select type" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {orgTypes.length > 0 ? (
                                                    orgTypes.map((type) => (
                                                        <SelectItem key={type.code} value={type.code}>
                                                            {type.name}
                                                        </SelectItem>
                                                    ))
                                                ) : (
                                                    // Fallback/Loading state
                                                    <div className="p-2 text-sm text-muted-foreground text-center">
                                                        {fetchingOptions ? "Loading..." : "No types found"}
                                                    </div>
                                                )}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="source"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Source *</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select source" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="website_form">Website Form</SelectItem>
                                                <SelectItem value="referral">Referral</SelectItem>
                                                <SelectItem value="cold_outreach">Cold Outreach</SelectItem>
                                                <SelectItem value="event">Event/Conference</SelectItem>
                                                <SelectItem value="partner">Partner</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>


                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="country"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Country</FormLabel>
                                        <Select
                                            onValueChange={(value) => {
                                                field.onChange(value)
                                                // Reset state when country changes
                                                form.setValue('state', '')
                                            }}
                                            defaultValue={field.value}
                                        >
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select Country" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {COUNTRIES.map((c) => (
                                                    <SelectItem key={c.code} value={c.code}>
                                                        {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />

                            <FormField
                                control={form.control}
                                name="state"
                                render={({ field }) => {
                                    const selectedCountry = form.watch('country')
                                    const states = selectedCountry ? COUNTRY_STATES[selectedCountry] : []

                                    return (
                                        <FormItem>
                                            <FormLabel>State</FormLabel>
                                            {states && states.length > 0 ? (
                                                <Select onValueChange={field.onChange} value={field.value}>
                                                    <FormControl>
                                                        <SelectTrigger>
                                                            <SelectValue placeholder="Select State" />
                                                        </SelectTrigger>
                                                    </FormControl>
                                                    <SelectContent>
                                                        {states.map((s) => (
                                                            <SelectItem key={s} value={s}>
                                                                {s}
                                                            </SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            ) : (
                                                <FormControl>
                                                    <Input placeholder="State" {...field} />
                                                </FormControl>
                                            )}
                                            <FormMessage />
                                        </FormItem>
                                    )
                                }}
                            />

                            <FormField
                                control={form.control}
                                name="city"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>City</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Mumbai" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                            <FormField
                                control={form.control}
                                name="interestedPlan"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Interested Plan</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select plan" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                {plans.length > 0 ? (
                                                    plans.map((plan) => (
                                                        <SelectItem key={plan.id} value={plan.name}>
                                                            {plan.name}
                                                        </SelectItem>
                                                    ))
                                                ) : (
                                                    <div className="p-2 text-sm text-muted-foreground text-center">
                                                        {fetchingOptions ? "Loading..." : "No plans found"}
                                                    </div>
                                                )}
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="estimatedBudget"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Budget</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select budget" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="<10000">{'< 10k'}</SelectItem>
                                                <SelectItem value="10000-25000">10k - 25k</SelectItem>
                                                <SelectItem value="25000-50000">25k - 50k</SelectItem>
                                                <SelectItem value="50000+">{'50k+'}</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="timeline"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Timeline</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select timeline" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="immediate">Immediate</SelectItem>
                                                <SelectItem value="1_month">1 Month</SelectItem>
                                                <SelectItem value="3_months">3 Months</SelectItem>
                                                <SelectItem value="6_months">6 Months+</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <FormField
                            control={form.control}
                            name="notes"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Notes</FormLabel>
                                    <FormControl>
                                        <Textarea
                                            placeholder="Any additional details..."
                                            className="resize-none"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={loading}>
                                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Save Lead
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    )
}
