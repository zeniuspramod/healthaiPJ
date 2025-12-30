"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@healthai/ui"
import { Button, Badge, Input } from "@healthai/ui"
import { Pagination } from "@healthai/ui"
import { Plus, Search, Edit, Trash2, Activity, Clock, Zap } from "lucide-react"
import { ImagingFormDialog } from "@/components/imaging/imaging-form-dialog"
import { useToast } from "@healthai/ui"

interface ImagingService {
    id: string
    code: string
    name: string
    category: string
    mrp: number
    duration: number
    turnaroundTime: number
    equipmentId?: string
    equipment?: { name: string }
    radiationExposure?: string
    isActive: boolean
}

const ITEMS_PER_PAGE = 10

export default function ImagingServicesPage() {
    const [services, setServices] = useState<ImagingService[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [selectedService, setSelectedService] = useState<ImagingService | null>(null)
    const [currentPage, setCurrentPage] = useState(1)
    const { toast } = useToast()

    useEffect(() => {
        fetchServices()
    }, [])

    const fetchServices = async () => {
        try {
            const res = await fetch("/api/imaging")
            if (res.ok) {
                const data = await res.json()
                setServices(data)
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to fetch imaging services",
                variant: "destructive",
            })
        } finally {
            setLoading(false)
        }
    }

    const handleSave = async () => {
        await fetchServices()
        setIsDialogOpen(false)
        setSelectedService(null)
    }

    const handleEdit = (service: ImagingService) => {
        setSelectedService(service)
        setIsDialogOpen(true)
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Are you sure you want to delete this service?")) return

        try {
            const res = await fetch(`/api/imaging/${id}`, { method: "DELETE" })
            if (res.ok) {
                toast({
                    title: "Success",
                    description: "Service deleted successfully",
                })
                fetchServices()
            } else {
                throw new Error()
            }
        } catch (error) {
            toast({
                title: "Error",
                description: "Failed to delete service",
                variant: "destructive",
            })
        }
    }

    const filteredServices = services.filter(s =>
        s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.category.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const totalPages = Math.ceil(filteredServices.length / ITEMS_PER_PAGE)
    const paginatedServices = filteredServices.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
    )

    const getRadiationBadge = (exposure?: string) => {
        if (!exposure || exposure === "None") return null
        const variants: Record<string, any> = {
            Low: { variant: "outline", className: "bg-green-100 text-green-800 border-green-200" },
            Medium: { variant: "outline", className: "bg-yellow-100 text-yellow-800 border-yellow-200" },
            High: { variant: "outline", className: "bg-red-100 text-red-800 border-red-200" },
        }
        return <Badge {...(variants[exposure] || variants.Low)}><Zap className="h-3 w-3 mr-1" />{exposure}</Badge>
    }

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-foreground">Imaging Services</h1>
                    <p className="text-muted-foreground">Manage radiology and imaging services</p>
                </div>
                <Button onClick={() => { setSelectedService(null); setIsDialogOpen(true) }} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Add Service
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by name, code, or category..."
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
                            <div className="text-muted-foreground">Loading services...</div>
                        </div>
                    ) : paginatedServices.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                            <Activity className="h-12 w-12 text-muted-foreground opacity-20 mb-4" />
                            <p className="text-muted-foreground">
                                {searchQuery ? "No services found matching your search" : "No imaging services added yet"}
                            </p>
                        </div>
                    ) : (
                        <>
                            <div className="space-y-2">
                                {paginatedServices.map((service) => (
                                    <div
                                        key={service.id}
                                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                                    >
                                        <div className="flex items-center gap-4 flex-1">
                                            <div className="p-2 bg-muted rounded-lg">
                                                <Activity className="h-4 w-4" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2">
                                                    <p className="font-semibold">{service.name}</p>
                                                    <Badge variant="outline" className="text-xs">
                                                        {service.code}
                                                    </Badge>
                                                    {getRadiationBadge(service.radiationExposure)}
                                                </div>
                                                <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1">
                                                    <span>{service.category}</span>
                                                    {service.equipment && (
                                                        <>
                                                            <span>•</span>
                                                            <span>{service.equipment.name}</span>
                                                        </>
                                                    )}
                                                    <span>•</span>
                                                    <span className="flex items-center gap-1">
                                                        <Clock className="h-3 w-3" />
                                                        {service.duration}min / {service.turnaroundTime}h TAT
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-4">
                                            <div className="text-right">
                                                <p className="text-lg font-bold">₹{service.mrp.toLocaleString('en-IN')}</p>
                                                <Badge variant={service.isActive ? "default" : "outline"} className="text-xs">
                                                    {service.isActive ? "Active" : "Inactive"}
                                                </Badge>
                                            </div>
                                            <div className="flex gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleEdit(service)}
                                                    title="Edit"
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() => handleDelete(service.id)}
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
                                total={filteredServices.length}
                                itemName="services"
                                onPageChange={setCurrentPage}
                                onPageSizeChange={() => { }}
                            />
                        </>
                    )}
                </CardContent>
            </Card>

            <ImagingFormDialog
                open={isDialogOpen}
                onOpenChange={setIsDialogOpen}
                service={selectedService}
                onSave={handleSave}
            />
        </div>
    )
}
