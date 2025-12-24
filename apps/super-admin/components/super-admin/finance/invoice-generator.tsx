"use client"

import { useState } from "react"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    Button,
    Label,
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
    Badge,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@healthai/ui"
import { Calendar, Loader2, CheckCircle, AlertTriangle } from "lucide-react"

interface InvoiceGeneratorProps {
    open: boolean
    onOpenChange: (open: boolean) => void
}

import useSWR from "swr"
import { useToast } from "@healthai/ui"

export function InvoiceGenerator({ open, onOpenChange }: InvoiceGeneratorProps) {
    const { toast } = useToast()
    const [step, setStep] = useState(1)
    const [isGenerating, setIsGenerating] = useState(false)
    const [period, setPeriod] = useState("Dec 2024") // Simplified period selection

    // Fetch Billable Tenants
    // Only fetch when dialog is open and step is active
    const { data, isLoading } = useSWR(
        open ? '/api/finance/invoices/preview' : null,
        (url) => fetch(url).then(res => res.json())
    )

    const tenants = data?.tenants || []
    const operatingState = data?.operatingState || "Loading..."

    const totalRevenue = tenants.reduce((sum: number, t: any) => sum + (t.totalAmount || 0), 0)

    const handleGenerate = async () => {
        setIsGenerating(true)
        try {
            const promises = tenants.map((t: any) =>
                fetch('/api/finance/invoices', {
                    method: 'POST',
                    body: JSON.stringify({
                        tenantId: t.id,
                        period: period,
                        items: [{
                            description: `Subscription Plan - ${t.plan}`,
                            quantity: 1,
                            unitPrice: t.amount
                        }]
                    })
                }).then(res => {
                    if (!res.ok) throw new Error(`Failed for ${t.name}`)
                    return res.json()
                })
            )

            await Promise.all(promises)

            toast({ title: "Success", description: `${tenants.length} invoices generated successfully.` })
            setStep(3)
        } catch (error) {
            console.error(error)
            toast({ title: "Error", description: "Failed to generate some invoices.", variant: "destructive" })
        } finally {
            setIsGenerating(false)
        }
    }

    const reset = () => {
        setStep(1)
        onOpenChange(false)
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-4xl">
                <DialogHeader>
                    <DialogTitle>Generate Invoices</DialogTitle>
                    <DialogDescription>
                        Create and email invoices for the billing period.
                    </DialogDescription>
                </DialogHeader>

                {step === 1 && (
                    <div className="space-y-6 py-4">
                        <div className="grid gap-4">
                            <div className="space-y-2">
                                <Label>Billing Period</Label>
                                <Select value={period} onValueChange={setPeriod}>
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="Dec 2024">December 2024</SelectItem>
                                        <SelectItem value="Nov 2024">November 2024</SelectItem>
                                        <SelectItem value="Oct 2024">October 2024</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="bg-blue-50 p-4 rounded-lg flex gap-3 text-blue-800 text-sm">
                                <AlertTriangle className="h-5 w-5 shrink-0" />
                                <div>
                                    <p className="font-semibold">Tax Calculation Rule Applied</p>
                                    <p>Your Operating State: <strong>{operatingState}</strong></p>
                                    <p className="mt-1">
                                        System will automatically apply <strong>CGST+SGST</strong> for tenants in {operatingState},
                                        and <strong>IGST</strong> for all others.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
                            <Button onClick={() => setStep(2)} disabled={isLoading || tenants.length === 0}>
                                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : `Preview ${tenants.length} Invoices`}
                            </Button>
                        </DialogFooter>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-6 py-4">
                        <div className="max-h-[400px] overflow-auto border rounded-md">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Tenant</TableHead>
                                        <TableHead>Billing State</TableHead>
                                        <TableHead>Plan & Usage</TableHead>
                                        <TableHead>Tax Rule</TableHead>
                                        <TableHead className="text-right">Total Amount</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {tenants.map((t: any) => (
                                        <TableRow key={t.id}>
                                            <TableCell className="font-medium">{t.name}</TableCell>
                                            <TableCell>{t.state}</TableCell>
                                            <TableCell>
                                                <div>{t.plan}</div>
                                                {/* <div className="text-xs text-muted-foreground">{t.usage}</div> */}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className={t.taxRule.includes('IGST') ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-purple-200 bg-purple-50 text-purple-700'}>
                                                    {t.taxRule}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right font-bold">
                                                {t.currency === 'INR' ? '₹' : '$'}{t.totalAmount.toFixed(2)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>

                        <div className="flex items-center justify-between border-t pt-4">
                            <p className="text-sm text-muted-foreground">Total Revenue to be Invoiced: <strong>{tenants.length > 0 && tenants[0].currency === 'INR' ? '₹' : '$'}{totalRevenue.toLocaleString()}</strong></p>
                            <p className="text-xs text-muted-foreground">(Mixed currencies displayed as raw sum if applicable)</p>
                        </div>

                        <DialogFooter>
                            <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                            <Button onClick={handleGenerate} disabled={isGenerating} className="bg-[#FF6B35] hover:bg-[#E55A2B]">
                                {isGenerating ? (
                                    <>
                                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                        Generating...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle className="h-4 w-4 mr-2" />
                                        Generate & Send {tenants.length} Invoices
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </div>
                )}

                {step === 3 && (
                    <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
                        <div className="bg-green-100 p-4 rounded-full">
                            <CheckCircle className="h-8 w-8 text-green-600" />
                        </div>
                        <div className="space-y-2">
                            <h3 className="text-xl font-bold text-[#1E3A5F]">Invoices Generated Successfully</h3>
                            <p className="text-muted-foreground max-w-sm">
                                {tenants.length} invoices have been created and sent to tenant billing contacts.
                                Copies are available in the Invoice List.
                            </p>
                        </div>
                        <Button onClick={reset} className="mt-4">Back to Dashboard</Button>
                    </div>
                )}

            </DialogContent>
        </Dialog>
    )
}
