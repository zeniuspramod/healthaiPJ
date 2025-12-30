"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Badge, Input } from "@healthai/ui"
import { Pagination } from "@healthai/ui"
import { Plus, Search, Eye, Edit, Trash2, Wrench, Activity, AlertCircle } from "lucide-react"
import { EquipmentFormDialog } from "@/components/equipment/equipment-form-dialog"
import { useToast } from "@healthai/ui"
import { format } from "date-fns"

interface Equipment {
    id: string
    name: string
    code: string
    type: string
    manufacturer?: string
    model?: string
    serialNumber?: string
    status: string
    location?: string
    department?: string
    purchaseDate?: Date
    warrantyExpiry?: Date
    lastServiceDate?: Date
    nextServiceDate?: Date
    requiresCalibration: boolean
    lastCalibrationDate?: Date
    isActive: boolean
}

const ITEMS_PER_PAGE = 10

export default function EquipmentPage() {
    const [equipment, setEquipment] = useState<Equipment[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const { toast } = useToast()

    useEffect(() => {
        fetchEquipment()
    }, [])

    const fetchEquipment = async () => {
        try {
            const res = await fetch("/api/equipment")
            if (res.ok) {
                const data = await res.json()
                setEquipment(data.map((e: any) => ({
                    ...e,
                    purchaseDate: e.purchaseDate ? new Date(e.purchaseDate) : undefined,
                    warrantyExpiry: e.warrantyExpiry ? new Date(e.warrantyExpiry) : undefined,
                    lastServiceDate: e.lastServiceDate ? new Date(e.lastServiceDate) : undefined,
                    nextServiceDate: e.nextServiceDate ? new Date(e.nextServiceDate) : undefined,
                    lastCalibrationDate: e.lastCalibrationDate ? new Date(e.lastCalibrationDate) : undefined,
                })))
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch equipment",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        await fetchEquipment()
        setIsDialogOpen(false)
        setSelectedEquipment(null)
    }

    const handleEdit = (equip: Equipment) => {
        setSelectedEquipment(equip)
        setIsDialogOpen(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this equipment?")) return

        try {
            const res = await fetch(`/api/equipment/${id}`, { method: "DELETE" })
            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Equipment deleted successfully",
                })
                fetchEquipment()
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete equipment",
                variant: "destructive",
            })
        }
    }

    const filteredEquipment = equipment.filter(e =>
        e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.code?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.type.toLowerCase().includes(searchQuery.toLowerCase()) ||
        e.manufacturer?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const totalPages = Math.ceil(filteredEquipment.length / ITEMS_PER_PAGE)
    const paginatedEquipment = filteredEquipment.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    )

    const getStatusBadge = (status: string) => {
        const variants: Record<string, any> = {
            ACTIVE: { variant: "default", className: "bg-green-100 text-green-800 border-green-200" },
            MAINTENANCE: { variant: "outline", className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
            RETIRED: { variant: "outline", className: "bg-gray-100 text-gray-800 border-gray-200" },
        }
        return variants[status] || variants.ACTIVE
    }

    const getTypeIcon = (type: string) => {
        if (type.includes("imaging") || ["xray", "ct", "mri", "ultrasound"].includes(type)) {
            return <Activity className="h-4 w-4" />
        }
        return <Wrench className="h-4 w-4" />
    }

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Equipment Management</h1>
                    <p className="text-muted-foreground">Manage laboratory and imaging equipment</p>
                </div>
                <Button onClick={() => { setSelectedEquipment(null); setIsDialogOpen(true) }} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Equipment
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, code, type, or manufacturer..."
                            value={searchQuery}
                            onChange={(e) => {
                                setSearchQuery(e.target.value)
                                setCurrentPage(1)
                            }}
                            className="pl-10"
                        />
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <div className="text-muted-foreground">Loading equipment...</div>
                        </div>
                    ) : paginatedEquipment.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Wrench className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                            <p className="text-muted-foreground">
                                {searchQuery ? "No equipment found matching your search" : "No equipment added yet"}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2">
                                {paginatedEquipment.map((equip) => (
                                    <div
                                        key={equip.id}
                                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className="p-2 bg-muted rounded-lg">
                                                {getTypeIcon(equip.type)}
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-semibold">{equip.name}</p>
                                                    {equip.code && (
                                                        <Badge variant="outline" className="text-xs">
                                                            {equip.code}
                                                        </Badge>
                                                    )}
                                                </div>
                                                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                                    <span className="capitalize">{equip.type.replace(/_/g, ' ')}</span>
                                                    {equip.manufacturer && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{equip.manufacturer}</span>
                                                        </>
                                                    )}
                                                    {equip.model && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{equip.model}</span>
                                                        </>
                                                    )}
                                                    {equip.location && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{equip.location}</span>
                                                        </>
                                                    )}
                                                </div>
                                                {equip.nextServiceDate && new Date(equip.nextServiceDate) < new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) && (
                                                    <div className="flex items-center gap-1 text-xs text-amber-600 mt-1">
                                                        <AlertCircle className="h-3 w-3" />
                                                        Service due: {format(equip.nextServiceDate, "MMM dd, yyyy")}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <Badge {...getStatusBadge(equip.status)}>
                                                {equip.status}
                                            </Badge>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(equip)}
                                                    title="Edit"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(equip.id)}
                                                    title="Delete"
                                                >
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <Pagination
                                currentPage={currentPage}
                                totalPages={totalPages}
                                pageSize={ITEMS_PER_PAGE}
                                pageSizeOptions={[10, 25, 50]}
                                total={filteredEquipment.length}
                                itemName="equipment"
                                onPageChange={setCurrentPage}
                                onPageSizeChange={() => { }}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            <EquipmentFormDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                equipment={selectedEquipment}
                onSave={handleSave}
            />
        </div>
    )
}
