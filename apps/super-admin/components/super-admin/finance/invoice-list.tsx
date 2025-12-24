"use client"

import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
    Button,
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
    Badge,
    Input,
    Skeleton
} from "@healthai/ui"
import { Search, Filter, Download, ArrowUpRight } from "lucide-react"
import useSWR from "swr"
import { format } from "date-fns"

const fetcher = (url: string) => fetch(url).then(res => res.json())

export function InvoiceList({ country }: { country: string }) {
    const { data: invoices, error, isLoading } = useSWR(
        `/api/finance/invoices${country && country !== 'All' ? `?country=${country}` : ''}`,
        fetcher
    )

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "paid": return <Badge className="bg-green-100 text-green-800 hover:bg-green-200">Paid</Badge>
            case "sent": return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200">Sent</Badge>
            case "pending": return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-200">Pending</Badge>
            case "overdue": return <Badge className="bg-red-100 text-red-800 hover:bg-red-200">Overdue</Badge>
            default: return <Badge variant="outline">{status}</Badge>
        }
    }

    if (isLoading) return <Card><CardContent className="p-6"><Skeleton className="h-[300px] w-full" /></CardContent></Card>
    if (error) return <div className="text-red-500 p-4">Failed to load invoices</div>

    return (
        <Card>
            <CardHeader>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <CardTitle>Invoices & Revenue</CardTitle>
                        <CardDescription>Global invoice history across all tenants</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Invoice #</TableHead>
                            <TableHead>Tenant</TableHead>
                            <TableHead>Date Issued</TableHead>
                            <TableHead>Due Date</TableHead>
                            <TableHead>Tax Breakdown</TableHead>
                            <TableHead>Total Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {invoices?.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                    No invoices generated yet. Use the "Generate Invoices" button to create one.
                                </TableCell>
                            </TableRow>
                        ) : (
                            invoices?.map((invoice: any) => {
                                const taxDetails = invoice.taxBreakdown as any
                                const taxLabel = taxDetails?.igst > 0 ? `IGST: ${taxDetails.igst}` : `CGST: ${taxDetails?.cgst}`
                                const currencySymbol = invoice.currency === 'INR' ? '₹' : '$'

                                return (
                                    <TableRow key={invoice.id}>
                                        <TableCell className="font-medium text-blue-600">{invoice.invoiceNumber}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium">{invoice.tenant?.name || 'Unknown'}</span>
                                                <ArrowUpRight className="h-3 w-3 text-muted-foreground cursor-pointer hover:text-primary" />
                                            </div>
                                        </TableCell>
                                        <TableCell>{format(new Date(invoice.dateIssued), 'MMM d, yyyy')}</TableCell>
                                        <TableCell>{format(new Date(invoice.dueDate), 'MMM d, yyyy')}</TableCell>
                                        <TableCell>
                                            <Badge variant="outline" className="text-xs">
                                                {taxLabel}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="font-bold">{currencySymbol}{invoice.totalAmount.toFixed(2)}</TableCell>
                                        <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="ghost" size="sm">
                                                <Download className="h-4 w-4 text-gray-500" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                )
                            })
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
