"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import { Button, Input, Label, Badge } from "@healthai/ui"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@healthai/ui"
import { Plus, MapPin, Trash2, Edit, CheckCircle, XCircle, Loader2 } from "lucide-react"
import { toast } from "sonner"

interface ServiceableArea {
    id: string
    pincode: string
    areaName: string
    city: string | null
    state: string | null
    isActive: boolean
    homeCollectionFee: number
    createdAt: string
}

export default function ServiceableAreasPage() {
    const [areas, setAreas] = useState<ServiceableArea[]>([])
    const [loading, setLoading] = useState(true)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editingArea, setEditingArea] = useState<ServiceableArea | null>(null)

    // Form state
    const [pincode, setPincode] = useState("")
    const [areaName, setAreaName] = useState("")
    const [city, setCity] = useState("")
    const [state, setState] = useState("")
    const [homeCollectionFee, setHomeCollectionFee] = useState("100")
    const [submitting, setSubmitting] = useState(false)

    useEffect(() => {
        fetchAreas()
    }, [])

    const fetchAreas = async () => {
        setLoading(true)
        try {
            const res = await fetch("/api/serviceable-areas")
            if (res.ok) {
                const data = await res.json()
                setAreas(data)
            } else {
                toast.error("Failed to load serviceable areas")
            }
        } catch (error) {
            console.error("Error fetching areas:", error)
            toast.error("Failed to load serviceable areas")
        } finally {
            setLoading(false)
        }
    }

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()

        if (pincode.length !== 6) {
            toast.error("Pincode must be 6 digits")
            return
        }

        if (!areaName.trim()) {
            toast.error("Area name is required")
            return
        }

        setSubmitting(true)
        try {
            const url = editingArea
                ? `/api/serviceable-areas/${editingArea.id}`
                : "/api/serviceable-areas"

            const method = editingArea ? "PUT" : "POST"

            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    pincode,
                    areaName,
                    city: city || null,
                    state: state || null,
                    homeCollectionFee: parseFloat(homeCollectionFee)
                })
            })

            if (res.ok) {
                toast.success(editingArea ? "Area updated successfully" : "Area added successfully")
                setDialogOpen(false)
                resetForm()
                fetchAreas()
            } else {
                const error = await res.json()
                toast.error(error.error || "Failed to save area")
            }
        } catch (error) {
            console.error("Error saving area:", error)
            toast.error("Failed to save area")
        } finally {
            setSubmitting(false)
        }
    }

    const handleEdit = (area: ServiceableArea) => {
        setEditingArea(area)
        setPincode(area.pincode)
        setAreaName(area.areaName)
        setCity(area.city || "")
        setState(area.state || "")
        setHomeCollectionFee(area.homeCollectionFee.toString())
        setDialogOpen(true)
    }

    const handleToggleActive = async (area: ServiceableArea) => {
        try {
            const res = await fetch(`/api/serviceable-areas/${area.id}/toggle`, {
                method: "PATCH"
            })

            if (res.ok) {
                toast.success(area.isActive ? "Area deactivated" : "Area activated")
                fetchAreas()
            } else {
                toast.error("Failed to update area status")
            }
        } catch (error) {
            console.error("Error toggling area:", error)
            toast.error("Failed to update area status")
        }
    }

    const handleDelete = async (area: ServiceableArea) => {
        if (!confirm(`Are you sure you want to delete ${area.areaName}?`)) {
            return
        }

        try {
            const res = await fetch(`/api/serviceable-areas/${area.id}`, {
                method: "DELETE"
            })

            if (res.ok) {
                toast.success("Area deleted successfully")
                fetchAreas()
            } else {
                toast.error("Failed to delete area")
            }
        } catch (error) {
            console.error("Error deleting area:", error)
            toast.error("Failed to delete area")
        }
    }

    const resetForm = () => {
        setEditingArea(null)
        setPincode("")
        setAreaName("")
        setCity("")
        setState("")
        setHomeCollectionFee("100")
    }

    const handleDialogClose = (open: boolean) => {
        setDialogOpen(open)
        if (!open) {
            resetForm()
        }
    }

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Serviceable Areas</h1>
                    <p className="text-muted-foreground">
                        Manage pincodes for home collection service
                    </p>
                </div>

                <Dialog open={dialogOpen} onOpenChange={handleDialogClose}>
                    <DialogTrigger asChild>
                        <Button>
                            <Plus className="mr-2 h-4 w-4" />
                            Add Area
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>
                                {editingArea ? "Edit Serviceable Area" : "Add Serviceable Area"}
                            </DialogTitle>
                        </DialogHeader>

                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="pincode">Pincode *</Label>
                                <Input
                                    id="pincode"
                                    placeholder="Enter 6-digit pincode"
                                    value={pincode}
                                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                    maxLength={6}
                                    required
                                    disabled={!!editingArea} // Can't change pincode when editing
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="areaName">Area Name *</Label>
                                <Input
                                    id="areaName"
                                    placeholder="e.g., Sector 62, Noida"
                                    value={areaName}
                                    onChange={(e) => setAreaName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="city">City</Label>
                                    <Input
                                        id="city"
                                        placeholder="e.g., Noida"
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="state">State</Label>
                                    <Input
                                        id="state"
                                        placeholder="e.g., Uttar Pradesh"
                                        value={state}
                                        onChange={(e) => setState(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="fee">Home Collection Fee (₹)</Label>
                                <Input
                                    id="fee"
                                    type="number"
                                    placeholder="100"
                                    value={homeCollectionFee}
                                    onChange={(e) => setHomeCollectionFee(e.target.value)}
                                    min="0"
                                    step="10"
                                />
                            </div>

                            <div className="flex gap-3 pt-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => handleDialogClose(false)}
                                    className="flex-1"
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={submitting} className="flex-1">
                                    {submitting ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <CheckCircle className="mr-2 h-4 w-4" />
                                            {editingArea ? "Update" : "Add"} Area
                                        </>
                                    )}
                                </Button>
                            </div>
                        </form>
                    </DialogContent>
                </Dialog>
            </div>

            {/* Stats */}
            <div className="grid gap-4 md:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Total Areas
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{areas.length}</div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Active Areas
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {areas.filter(a => a.isActive).length}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium text-muted-foreground">
                            Inactive Areas
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            {areas.filter(a => !a.isActive).length}
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Areas List */}
            <Card>
                <CardHeader>
                    <CardTitle>Serviceable Pincodes</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="flex items-center justify-center py-12">
                            <Loader2 className="h-8 w-8 animate-spin text-primary" />
                        </div>
                    ) : areas.length === 0 ? (
                        <div className="text-center py-12">
                            <MapPin className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                            <p className="text-muted-foreground">No serviceable areas added yet</p>
                            <p className="text-sm text-muted-foreground mt-1">
                                Add pincodes to enable home collection service
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {areas.map((area) => (
                                <div
                                    key={area.id}
                                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-3">
                                            <div className="bg-primary/10 p-2 rounded-lg">
                                                <MapPin className="h-4 w-4 text-primary" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2">
                                                    <h3 className="font-semibold">{area.areaName}</h3>
                                                    <Badge variant={area.isActive ? "default" : "secondary"}>
                                                        {area.isActive ? "Active" : "Inactive"}
                                                    </Badge>
                                                </div>
                                                <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                                                    <span className="font-mono">{area.pincode}</span>
                                                    {area.city && <span>{area.city}</span>}
                                                    {area.state && <span>{area.state}</span>}
                                                    <span>₹{area.homeCollectionFee} fee</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleEdit(area)}
                                        >
                                            <Edit className="h-4 w-4" />
                                        </Button>

                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleToggleActive(area)}
                                        >
                                            {area.isActive ? (
                                                <XCircle className="h-4 w-4 text-orange-600" />
                                            ) : (
                                                <CheckCircle className="h-4 w-4 text-green-600" />
                                            )}
                                        </Button>

                                        <Button
                                            size="sm"
                                            variant="outline"
                                            onClick={() => handleDelete(area)}
                                        >
                                            <Trash2 className="h-4 w-4 text-red-600" />
                                        </Button>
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
