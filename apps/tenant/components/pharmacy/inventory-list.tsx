"use client"

import { useEffect, useState } from "react"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Search, Plus, AlertTriangle } from "lucide-react"
import { StockManager } from "./stock-manager"

interface Medication {
    id: string
    name: string
    genericName: string
    category: string
    stockQuantity: number
    unitPrice: number
    expiryDate: string
    status: string
}

export function InventoryList() {
    const [medications, setMedications] = useState<Medication[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState("")
    const [statusFilter, setStatusFilter] = useState("all")

    useEffect(() => {
        fetchMedications()
    }, [search, statusFilter])

    const fetchMedications = async () => {
        try {
            let url = "/api/pharmacy/medications?"
            if (search) url += `search=${search}&`
            if (statusFilter && statusFilter !== "all") url += `status=${statusFilter}`

            const res = await fetch(url)
            const data = await res.json()
            setMedications(data)
        } catch (error) {
            console.error("Failed to fetch medications", error)
        } finally {
            setLoading(false)
        }
    }

    const getStatusColor = (status: string) => {
        switch (status) {
            case "in-stock":
                return "bg-green-500"
            case "low-stock":
                return "bg-yellow-500"
            case "out-of-stock":
                return "bg-red-500"
            case "expired":
                return "bg-gray-500"
            default:
                return "bg-blue-500"
        }
    }

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <CardTitle>Medication Inventory</CardTitle>
                    <Button>
                        <Plus className="mr-2 h-4 w-4" /> Add Medication
                    </Button>
                </div>
                <div className="flex items-center space-x-2 mt-4">
                    <div className="relative flex-1">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search medications..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-8"
                        />
                    </div>
                    <Select
                        value={statusFilter}
                        onValueChange={setStatusFilter}
                    >
                        <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Filter by status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="in-stock">In Stock</SelectItem>
                            <SelectItem value="low-stock">Low Stock</SelectItem>
                            <SelectItem value="out-of-stock">Out of Stock</SelectItem>
                            <SelectItem value="expired">Expired</SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Stock</TableHead>
                            <TableHead>Price</TableHead>
                            <TableHead>Expiry</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {medications.map((med) => (
                            <TableRow key={med.id}>
                                <TableCell>
                                    <div className="font-medium">{med.name}</div>
                                    <div className="text-xs text-muted-foreground">
                                        {med.genericName}
                                    </div>
                                </TableCell>
                                <TableCell className="capitalize">{med.category}</TableCell>
                                <TableCell>
                                    <div className="flex items-center">
                                        {med.stockQuantity}
                                        {med.stockQuantity < 10 && (
                                            <AlertTriangle className="ml-2 h-4 w-4 text-yellow-500" />
                                        )}
                                    </div>
                                </TableCell>
                                <TableCell>${med.unitPrice.toFixed(2)}</TableCell>
                                <TableCell>
                                    {new Date(med.expiryDate).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                    <Badge className={getStatusColor(med.status)}>
                                        {med.status}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <div className="flex space-x-2">
                                        <StockManager
                                            medicationId={med.id}
                                            medicationName={med.name}
                                            currentStock={med.stockQuantity}
                                            onUpdate={fetchMedications}
                                        />
                                        <Button variant="outline" size="sm">
                                            Edit
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                        {medications.length === 0 && !loading && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No medications found.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
