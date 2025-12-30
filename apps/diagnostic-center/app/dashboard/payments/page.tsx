"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Input, Badge } from "@healthai/ui"
import { Search, Download, Calendar as CalendarIcon, DollarSign, CreditCard, Banknote } from "lucide-react"
import { Calendar } from "@healthai/ui"
import { Popover, PopoverContent, PopoverTrigger } from "@healthai/ui"
import { format, subDays } from "date-fns"
import { cn } from "@/lib/utils"

interface PaymentRecord {
    id: string
    date: Date
    receiptNumber: string
    patientName: string
    amount: number
    method: string
    status: string
    transactionId?: string
}

export default function PaymentReconciliationPage() {
    const [payments, setPayments] = useState<PaymentRecord[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [dateRange, setDateRange] = useState({
        from: subDays(new Date(), 7),
        to: new Date(),
    })

    useEffect(() => {
        fetchPayments()
    }, [dateRange])

    const fetchPayments = async () => {
        try {
            const params = new URLSearchParams({
                startDate: dateRange.from.toISOString(),
                endDate: dateRange.to.toISOString(),
            })
            const res = await fetch(`/api/payments/reconciliation?${params}`)
            if (res.ok) {
                const data = await res.json()
                setPayments(data.map((p: any) => ({
                    ...p,
                    date: new Date(p.date),
                })))
            }
        } catch (error) {
            console.error("Failed to fetch payments", error)
        } finally {
            setLoading(false)
        }
    }

    const handleExport = async () => {
        const params = new URLSearchParams({
            startDate: dateRange.from.toISOString(),
            endDate: dateRange.to.toISOString(),
        })
        window.open(`/api/payments/export?${params}`, '_blank')
    }

    const filteredPayments = payments.filter(payment =>
        payment.patientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        payment.transactionId?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const totalAmount = filteredPayments.reduce((sum, p) => sum + p.amount, 0)
    const cashTotal = filteredPayments.filter(p => p.method === "CASH").reduce((sum, p) => sum + p.amount, 0)
    const upiTotal = filteredPayments.filter(p => p.method === "UPI").reduce((sum, p) => sum + p.amount, 0)
    const cardTotal = filteredPayments.filter(p => p.method === "CARD").reduce((sum, p) => sum + p.amount, 0)

    const getMethodIcon = (method: string) => {
        switch (method) {
            case "CASH": return <Banknote className="h-4 w-4" />
            case "UPI": return <DollarSign className="h-4 w-4" />
            case "CARD": return <CreditCard className="h-4 w-4" />
            default: return null
        }
    }

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Payment Reconciliation</h1>
                    <p className="text-muted-foreground">Track and reconcile all payments</p>
                </div>
                <div className="flex gap-2">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" className="gap-2">
                                <CalendarIcon className="h-4 w-4" />
                                {format(dateRange.from, "MMM dd")} - {format(dateRange.to, "MMM dd, yyyy")}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="end">
                            <div className="p-4 space-y-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => setDateRange({ from: new Date(), to: new Date() })}
                                >
                                    Today
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => setDateRange({ from: subDays(new Date(), 7), to: new Date() })}
                                >
                                    Last 7 Days
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full"
                                    onClick={() => setDateRange({ from: subDays(new Date(), 30), to: new Date() })}
                                >
                                    Last 30 Days
                                </Button>
                            </div>
                        </PopoverContent>
                    </Popover>
                    <Button onClick={handleExport} className="gap-2">
                        <Download className="h-4 w-4" />
                        Export to Excel
                    </Button>
                </div>
            </div>

            {/* Summary Cards */}
            <div className="grid gap-4 md:grid-cols-4">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Total Collection</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{totalAmount.toLocaleString('en-IN')}</div>
                        <p className="text-xs text-muted-foreground mt-1">{filteredPayments.length} transactions</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Cash</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{cashTotal.toLocaleString('en-IN')}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {filteredPayments.filter(p => p.method === "CASH").length} transactions
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">UPI</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{upiTotal.toLocaleString('en-IN')}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {filteredPayments.filter(p => p.method === "UPI").length} transactions
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">Card</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{cardTotal.toLocaleString('en-IN')}</div>
                        <p className="text-xs text-muted-foreground mt-1">
                            {filteredPayments.filter(p => p.method === "CARD").length} transactions
                        </p>
                    </CardContent>
                </Card>
            </div>

            {/* Payments Table */}
            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by patient name, receipt number, or transaction ID..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="pl-10"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-muted-foreground">Loading payments...</div>
                        </div>
                    ) : filteredPayments.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <DollarSign className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                            <p className="text-muted-foreground">No payments found</p>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {filteredPayments.map((payment) => (
                                <div
                                    key={payment.id}
                                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="p-2 bg-muted rounded-lg">
                                            {getMethodIcon(payment.method)}
                                        </div>
                                        <div>
                                            <p className="font-medium">{payment.patientName}</p>
                                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <span>{payment.receiptNumber}</span>
                                                <span>•</span>
                                                <span>{format(payment.date, "MMM dd, yyyy HH:mm")}</span>
                                                {payment.transactionId && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="font-mono text-xs">{payment.transactionId}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <div className="text-right">
                                            <p className="text-lg font-bold">₹{payment.amount.toLocaleString('en-IN')}</p>
                                            <Badge variant="outline" className="text-xs">
                                                {payment.method}
                                            </Badge>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
