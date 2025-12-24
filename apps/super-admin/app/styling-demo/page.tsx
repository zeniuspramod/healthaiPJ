"use client"

import { useState } from "react"
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    Button,
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
    Switch,
} from "@healthai/ui"

export default function StylingDemoPage() {
    const [open, setOpen] = useState(false)

    return (
        <div className="container mx-auto py-10 space-y-8">
            <div className="flex flex-col space-y-2">
                <h1 className="text-3xl font-bold">Tailwind v4 Monorepo Verification</h1>
                <p className="text-muted-foreground">
                    This page verifies that utility classes from <code>@healthai/ui</code> are correctly scanned and generated.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Test 1: Dialogs (Z-Index & Positioning) */}
                <Card>
                    <CardHeader>
                        <CardTitle>Dialog Component Test</CardTitle>
                        <CardDescription>
                            Verifies <code>z-[201]</code>, <code>top-[50%]</code>, <code>left-[50%]</code>, and transforms.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="outline">Open Standard Dialog</Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>It Works!</DialogTitle>
                                    <DialogDescription>
                                        If you can see this centered, the arbitrary value classes are working correctly.
                                    </DialogDescription>
                                </DialogHeader>
                                <div className="py-4">
                                    <p>The overlay should be z-200. This content should be z-201.</p>
                                </div>
                            </DialogContent>
                        </Dialog>

                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button variant="destructive">Open Alert Dialog</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Critical Confirmation</AlertDialogTitle>
                                    <AlertDialogDescription>
                                        This component uses <code>z-[10001]</code>. If it appears above everything properly, the scanner is working deeply.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction>Continue</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </CardContent>
                </Card>

                {/* Test 2: Arbitrary Values */}
                <Card>
                    <CardHeader>
                        <CardTitle>Arbitrary Value Scanner Test</CardTitle>
                        <CardDescription>
                            These elements use specific arbitrary values that must be generated.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="p-4 border rounded bg-slate-50 relative h-32">
                            <div className="absolute top-[10%] left-[10%] bg-blue-500 text-white p-2 rounded z-[10]">
                                top-[10%] left-[10%]
                            </div>
                            <div className="absolute top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] bg-green-500 text-white p-2 rounded z-[20]">
                                Centered (Arbitrary Transform)
                            </div>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Inspect the elements above. If they are positioned correctly, the CSS bundle includes the generated classes.
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="p-4 bg-muted rounded-lg">
                <h3 className="font-semibold mb-2">Technical Details</h3>
                <ul className="list-disc pl-5 text-sm space-y-1">
                    <li>Tailwind Version: v4.0.0-alpha/beta</li>
                    <li>Configuration: recursive <code>@source</code> glob pattern</li>
                    <li>Target Package: <code>packages/ui/src/**/*.&#123;ts,tsx&#125;</code></li>
                </ul>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Switch / Toggle Test</CardTitle>
                        <CardDescription>
                            Verifies <code>data-[state=checked]:translate-x-5</code> variance.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="flex items-center space-x-2">
                            <div className="p-2 border rounded">
                                {/* We import Switch from our ui package */}
                                <Switch id="airplane-mode" />
                            </div>
                            <label htmlFor="airplane-mode">Airplane Mode</label>
                        </div>
                        <p className="text-sm text-muted">
                            Click the toggle. If the knob doesn't move, the arbitrary variant class is missing.
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
