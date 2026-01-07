"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge, Input } from "@healthai/ui"
import { Plus, Search, Edit, Trash2, Tag, Calendar } from "lucide-react"
import { DiscountFormDialog } from "@/components/discounts/discount-form-dialog"
import { useToast } from "@healthai/ui"
import { format } from "date-fns"

interface Discount {
    id: string
    name: string
    code: string
    type: "PERCENTAGE" | "FLAT" | "PACKAGE" | "REFERRAL" | "SEASONAL"
    value: number
    minOrderValue?: number
    applicableTests: string[]
    validFrom: Date
    validTo: Date
    isActive: boolean
    maxUsagePerPatient?: number
}

export default function DiscountsPage() {
    const [discounts, setDiscounts] = useState<Discount[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [selectedDiscount, setSelectedDiscount] = useState<Discount | null>(null)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const { toast } = useToast()

    const fetchDiscounts = async () => {
        try {
            const res = await fetch("/api/discounts")
            if (res.ok) {
                const data = await res.json()
                setDiscounts(data.map((d: any) => ({
                    ...d,
                    validFrom: new Date(d.validFrom),
                    validTo: new Date(d.validTo),
                })))
            }
        } catch (error) {
            console.error("Failed to fetch discounts", error)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchDiscounts()
    }, [])

    const handleCreate = () => {
        setSelectedDiscount(null)
        setIsDialogOpen(true)
    }

    const handleEdit = (discount: Discount) => {
        setSelectedDiscount(discount)
        setIsDialogOpen(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this discount?")) return

        try {
            const res = await fetch(`/api/discounts/${id}`, { method: "DELETE" })
            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Discount deleted successfully",
                })
                fetchDiscounts()
            } else {
                throw new Error("Delete failed")
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete discount",
                variant: "destructive",
            })
        }
    }

    const handleSave = () => {
        setIsDialogOpen(false)
        fetchDiscounts()
    }

    const getTypeColor = (type: string) => {
        switch (type) {
            case "PERCENTAGE": return "bg-blue-100 text-blue-800 border-blue-200"
            case "FLAT": return "bg-green-100 text-green-800 border-green-200"
            case "PACKAGE": return "bg-purple-100 text-purple-800 border-purple-200"
            case "REFERRAL": return "bg-orange-100 text-orange-800 border-orange-200"
            case "SEASONAL": return "bg-pink-100 text-pink-800 border-pink-200"
            default: return "bg-gray-100 text-gray-800 border-gray-200"
        }
    }

    const isExpired = (discount: Discount) => {
        return new Date() > discount.validTo
    }

    const isUpcoming = (discount: Discount) => {
        return new Date() < discount.validFrom
    }

    const filteredDiscounts = discounts.filter(discount =>
        discount.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        discount.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        discount.type.toLowerCase().includes(searchQuery.toLowerCase())
    )

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Discounts</h1>
                    <p className="text-muted-foreground">Manage discount rules and promotions</p>
                </div>
                <Button onClick={handleCreate} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Create Discount
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search discounts by name, code or type..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10"
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-muted-foreground">Loading discounts...</div>
                        </div>
                    ) : filteredDiscounts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Tag className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                            <p className="text-muted-foreground">
                                {searchQuery ? "No discounts found matching your search" : "No discounts created yet"}
                            </p>
                            {!searchQuery && (
                                <Button onClick={handleCreate} variant="outline" className="mt-4">
                                    Create Your First Discount
                                </Button>
                            )}
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredDiscounts.map((discount) => (
                                <div
                                    key={discount.id}
                                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3 mb-2">
                                            <h3 className="font-semibold text-lg text-foreground">{discount.name}</h3>
                                            <Badge variant="secondary" className="font-mono">
                                                {discount.code}
                                            </Badge>
                                            <Badge variant="outline" className={getTypeColor(discount.type)}>
                                                {discount.type}
                                            </Badge>
                                            {!discount.isActive && (
                                                <Badge variant="destructive" className="text-xs">
                                                    Inactive
                                                </Badge>
                                            )}
                                            {isExpired(discount) && (
                                                <Badge variant="outline" className="text-xs bg-gray-100">
                                                    Expired
                                                </Badge>
                                            )}
                                            {isUpcoming(discount) && (
                                                <Badge variant="outline" className="text-xs bg-yellow-100">
                                                    Upcoming
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-3 w-3" />
                                                {format(discount.validFrom, "MMM dd")} - {format(discount.validTo, "MMM dd, yyyy")}
                                            </span>
                                            {discount.minOrderValue && (
                                                <>
                                                    <span>•</span>
                                                    <span>Min Order: ₹{discount.minOrderValue}</span>
                                                </>
                                            )}
                                            {discount.maxUsagePerPatient && (
                                                <>
                                                    <span>•</span>
                                                    <span>Max {discount.maxUsagePerPatient}x per patient</span>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-6">
                                        <div className="text-right">
                                            <div className="text-2xl font-bold text-primary">
                                                {discount.type === "PERCENTAGE" ? `${discount.value}%` : `₹${discount.value}`}
                                            </div>
                                            <div className="text-xs text-muted-foreground">
                                                {discount.applicableTests.includes("ALL") ? "All Tests" : `${discount.applicableTests.length} tests`}
                                            </div>
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleEdit(discount)}
                                            >
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleDelete(discount.id)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <DiscountFormDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                discount={selectedDiscount}
                onSave={handleSave}
            />
        </div>
    )
}
