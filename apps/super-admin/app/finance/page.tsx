"use client"

import { useState } from "react"
import { SuperAdminLayout } from "@/components/super-admin-layout"
import { withSuperAdminPage } from "@/lib/with-super-admin-page"
import { Button, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@healthai/ui"
import { Plus, Download } from "lucide-react"
import { RevenueOverview } from "@/components/super-admin/finance/revenue-overview"
import { InvoiceList } from "@/components/super-admin/finance/invoice-list"
import { InvoiceGenerator } from "@/components/super-admin/finance/invoice-generator"
import useSWR from "swr"

function FinancePage() {
    const [isGeneratorOpen, setIsGeneratorOpen] = useState(false)
    const [selectedCountry, setSelectedCountry] = useState<string>("All")

    // Fetch countries for filter
    const { data: countries } = useSWR('/api/master/geography/countries', (url) => fetch(url).then(res => res.json()))

    return (
        <SuperAdminLayout>
            <div className="space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-3xl font-bold text-[#1E3A5F]">Finance Dashboard</h1>
                        <p className="text-muted-foreground mt-1">Manage global revenue, taxes, and invoicing.</p>
                    </div>
                    <div className="flex gap-2 items-center">
                        <div className="w-[200px]">
                            <Select value={selectedCountry} onValueChange={setSelectedCountry}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Filter by Country" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="All">All Countries</SelectItem>
                                    {countries?.map((c: any) => (
                                        <SelectItem key={c.id} value={c.code}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <Button variant="outline">
                            <Download className="h-4 w-4 mr-2" />
                            Export GSTR-1 Data
                        </Button>
                        <Button onClick={() => setIsGeneratorOpen(true)} className="bg-[#FF6B35] hover:bg-[#E55A2B]">
                            <Plus className="h-4 w-4 mr-2" />
                            Generate Invoices
                        </Button>
                    </div>
                </div>

                {/* Revenue Stats & Tax Liability */}
                <RevenueOverview country={selectedCountry} />

                {/* Invoices List */}
                <InvoiceList country={selectedCountry} />

                {/* Invoice Generator Modal */}
                <InvoiceGenerator
                    open={isGeneratorOpen}
                    onOpenChange={setIsGeneratorOpen}
                />
            </div>
        </SuperAdminLayout>
    )
}

export default withSuperAdminPage(FinancePage)
