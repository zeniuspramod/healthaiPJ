"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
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
    toast,
} from "@healthai/ui";
import { Plus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";

// Simplified schema for diagnostic walk-ins
const fastTrackSchema = z.object({
    firstName: z.string().min(2, "First name is required"),
    lastName: z.string().min(2, "Last name is required"),
    phone: z.string().min(10, "Phone number is required"),
    dateOfBirth: z.string().optional(), // Can verify age alternatively
    age: z.string().optional(), // Alternative to DOB
    gender: z.string().min(1, "Gender is required"),
    referringDoctorName: z.string().optional(),
    referringDoctorPhone: z.string().optional(),
    abhaId: z.string().optional(),
    abhaAddress: z.string().optional(),
});

interface FastTrackRegistrationFormProps {
    onSuccess?: (patientId: string, patientData?: any) => void;
}

export function FastTrackRegistrationForm({ onSuccess }: FastTrackRegistrationFormProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const router = useRouter();

    const [existingPatient, setExistingPatient] = useState<any>(null);

    const form = useForm<z.infer<typeof fastTrackSchema>>({
        // @ts-ignore
        resolver: zodResolver(fastTrackSchema),
        defaultValues: {
            firstName: "",
            lastName: "",
            phone: "",
            gender: "",
            abhaId: "",
            abhaAddress: "",
        },
    });

    const checkExistingPatient = async (phone: string) => {
        if (phone.length < 10) return;
        try {
            const res = await fetch(`/api/patients?search=${phone}`);
            if (res.ok) {
                const data = await res.json();
                if (data.patients && data.patients.length > 0) {
                    setExistingPatient(data.patients[0]);
                } else {
                    setExistingPatient(null);
                }
            }
        } catch (e) { console.error(e) }
    };

    const confirmExisting = () => {
        if (existingPatient && onSuccess) {
            onSuccess(existingPatient.id, existingPatient);
            setIsOpen(false);
            form.reset();
        }
    };

    const onSubmit = async (values: z.infer<typeof fastTrackSchema>) => {
        setIsLoading(true);
        try {
            // Calculate DOB from age if provided
            let dob = values.dateOfBirth;
            if (!dob && values.age) {
                const date = new Date();
                date.setFullYear(date.getFullYear() - parseInt(values.age));
                dob = date.toISOString().split('T')[0];
            }

            if (!dob) {
                toast({
                    title: "Error",
                    description: "Please provide either Date of Birth or Age",
                    variant: "destructive",
                });
                setIsLoading(false);
                return;
            }

            // TODO: Handle Referring Provider logic (Search/Create)
            // For now, we pass the raw text to the simplified API endpoint

            const response = await fetch("/api/patients", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    ...values,
                    dateOfBirth: dob,
                    isFastTrack: true, // Flag for backend to handle loose validation
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to register patient");
            }

            const result = await response.json();

            toast({
                title: "Patient Registered",
                description: "Walk-in patient created successfully.",
            });

            setIsOpen(false);
            form.reset();
            router.refresh();

            if (onSuccess) {
                onSuccess(result.id, result);
            }
        } catch (error) {
            console.error(error);
            toast({
                title: "Error",
                description: "Failed to create patient.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogTrigger asChild>
                <Button>
                    <Plus className="mr-2 h-4 w-4" />
                    Walk-in Registration
                </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Walk-in Registration</DialogTitle>
                    <DialogDescription>
                        Quickly register a patient for diagnostic tests.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    {existingPatient && (
                        <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-md flex justify-between items-center">
                            <div>
                                <div className="font-semibold text-blue-900">Found: {existingPatient.firstName} {existingPatient.lastName}</div>
                                <div className="text-xs text-blue-700">MRN: {existingPatient.mrn} | {existingPatient.gender}</div>
                            </div>
                            <Button size="sm" onClick={confirmExisting}>Use This Patient</Button>
                        </div>
                    )}
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="firstName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>First Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="John" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="lastName"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Last Name</FormLabel>
                                        <FormControl>
                                            <Input placeholder="Doe" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="phone"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Phone Number</FormLabel>
                                        <FormControl>
                                            <Input
                                                placeholder="+1234567890"
                                                {...field}
                                                onBlur={() => checkExistingPatient(field.value)}
                                            />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="gender"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Gender</FormLabel>
                                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                                            <FormControl>
                                                <SelectTrigger>
                                                    <SelectValue placeholder="Select gender" />
                                                </SelectTrigger>
                                            </FormControl>
                                            <SelectContent>
                                                <SelectItem value="male">Male</SelectItem>
                                                <SelectItem value="female">Female</SelectItem>
                                                <SelectItem value="other">Other</SelectItem>
                                            </SelectContent>
                                        </Select>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <FormField
                                control={form.control}
                                name="age"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>Age (Years)</FormLabel>
                                        <FormControl>
                                            <Input type="number" placeholder="30" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="flex items-end pb-2 text-sm text-muted-foreground">
                                OR Date of Birth
                            </div>
                        </div>

                        <FormField
                            control={form.control}
                            name="dateOfBirth"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Date of Birth</FormLabel>
                                    <FormControl>
                                        <Input type="date" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />

                        {/* ABHA Integration Fields */}
                        <div className="grid grid-cols-2 gap-4 pt-2 border-t">
                            <FormField
                                control={form.control}
                                name="abhaId"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>ABHA ID (Optional)</FormLabel>
                                        <FormControl>
                                            <Input placeholder="12-3456-7890-1234" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <FormField
                                control={form.control}
                                name="abhaAddress"
                                render={({ field }) => (
                                    <FormItem>
                                        <FormLabel>ABHA Address</FormLabel>
                                        <FormControl>
                                            <Input placeholder="name@abdm" {...field} />
                                        </FormControl>
                                        <FormMessage />
                                    </FormItem>
                                )}
                            />
                        </div>

                        <div className="border-t pt-4 mt-4">
                            <h4 className="text-sm font-medium mb-3">Referral Details (Optional)</h4>
                            <div className="grid grid-cols-2 gap-4">
                                <FormField
                                    control={form.control}
                                    name="referringDoctorName"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Referring Doctor Name</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Dr. Smith" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                                <FormField
                                    control={form.control}
                                    name="referringDoctorPhone"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Doctor Phone</FormLabel>
                                            <FormControl>
                                                <Input placeholder="Contact Number" {...field} />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>
                        </div>

                        <div className="flex justify-end space-x-2 pt-4">
                            <Button variant="outline" type="button" onClick={() => setIsOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={isLoading}>
                                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                Register & Check-In
                            </Button>
                        </div>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
