"use client"

import { useState } from "react"
import {
    Button,
    useToast,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger
} from "@healthai/ui"
import { Loader2, Database } from "lucide-react"

interface SeedDataButtonProps {
    tenantId: string
    onSettled?: () => void
}

export function SeedDataButton({ tenantId, onSettled }: SeedDataButtonProps) {
    const [isLoading, setIsLoading] = useState(false)
    const { toast } = useToast()

    const handleSeed = async () => {
        setIsLoading(true)
        try {
            const res = await fetch(`/api/tenants/${tenantId}/seed`, {
                method: "POST"
            })
            const data = await res.json()

            if (!res.ok) {
                throw new Error(data.error || "Failed to seed data")
            }

            toast({
                title: "Success",
                description: "Tenant data seeded successfully.",
                variant: "default",
            })
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.message,
                variant: "destructive",
            })
        } finally {
            setIsLoading(false)
            onSettled?.()
        }
    }

    return (
        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    variant="outline"
                    disabled={isLoading}
                    className="flex items-center gap-2"
                >
                    {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Database className="h-4 w-4" />}
                    Seed Data
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Seed Tenant Data</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to seed default data for this tenant? This will create equipment, lab tests, imaging services, and packages.
                        <br /><br />
                        <strong>Note:</strong> Existing data with the same unique codes will be updated. No data will be deleted.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleSeed}>
                        Confirm Seed
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    )
}
