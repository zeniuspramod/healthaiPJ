"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Plus, Search, Edit, Trash2, Phone, Mail, MapPin, Building2, UserPlus, Eye } from "lucide-react"
import { Button, Input, Badge } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@healthai/ui"
import { useDashboard } from "@/components/dashboard/dashboard-context"
import { AddProviderDialog } from "@/components/referring-providers/add-provider-dialog"

interface ReferringProvider {
    id: string
    type: string
    name: string
    phone: string
    email?: string
    hospitalName?: string
    commissionType: string
    commissionValue: number
    isActive: boolean
    totalReferrals: number
}

export default function ReferringProvidersPage() {
    const router = useRouter()
    const { user } = useDashboard()
    const [providers, setProviders] = useState<ReferringProvider[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")

    useEffect(() => {
        fetchProviders()
    }, [])

    const fetchProviders = async () => {
        try {
            const res = await fetch('/api/referring-providers')
            if (res.ok) {
                const data = await res.json()
                setProviders(data)
            }
        } catch (error) {
            console.error('Error fetching providers:', error)
        } finally {
            setLoading(false)
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to deactivate this provider?')) return

        try {
            const res = await fetch(`/api/referring-providers/${id}`, {
                method: 'DELETE'
            })
            if (res.ok) {
                fetchProviders()
            }
        } catch (error) {
            console.error('Error deleting provider:', error)
        }
    }

    const filteredProviders = providers.filter(p =>
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.phone.includes(searchQuery) ||
        p.hospitalName?.toLowerCase().includes(searchQuery.toLowerCase())
    )

    const isAdmin = user?.role === 'admin'

    return (
        <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Referring Providers</h1>
                    <p className="text-muted-foreground">Manage doctors, hospitals, and clinics</p>
                </div>
                <AddProviderDialog onSuccess={fetchProviders} />
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <CardTitle>All Providers</CardTitle>
                        <div className="relative w-72">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder="Search providers..."
                                className="pl-9"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <div className="text-center py-8 text-muted-foreground">Loading...</div>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Name</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Contact</TableHead>
                                    <TableHead>Hospital/Clinic</TableHead>
                                    <TableHead className="text-center">Referrals</TableHead>
                                    <TableHead>Commission</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {filteredProviders.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                            No providers found
                                        </TableCell>
                                    </TableRow>
                                ) : (
                                    filteredProviders.map((provider) => (
                                        <TableRow key={provider.id}>
                                            <TableCell className="font-medium">
                                                <div className="flex items-center gap-2">
                                                    {provider.type === 'hospital' ? (
                                                        <Building2 className="h-4 w-4 text-blue-500" />
                                                    ) : (
                                                        <UserPlus className="h-4 w-4 text-green-500" />
                                                    )}
                                                    {provider.name}
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">
                                                    {provider.type.charAt(0).toUpperCase() + provider.type.slice(1)}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-1 text-sm">
                                                    <Phone className="h-3 w-3" />
                                                    {provider.phone}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-sm text-muted-foreground">
                                                {provider.hospitalName || '-'}
                                            </TableCell>
                                            <TableCell className="text-center">
                                                <Badge variant="secondary">{provider.totalReferrals}</Badge>
                                            </TableCell>
                                            <TableCell className="text-sm">
                                                {provider.commissionType === 'percentage'
                                                    ? `${provider.commissionValue}%`
                                                    : `₹${provider.commissionValue}`}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant={provider.isActive ? "default" : "secondary"}>
                                                    {provider.isActive ? 'Active' : 'Inactive'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => router.push(`/dashboard/referring-providers/${provider.id}`)}
                                                        title="View Details"
                                                    >
                                                        <Eye className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => router.push(`/dashboard/referring-providers/${provider.id}/edit`)}
                                                        title="Edit Provider"
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    {isAdmin && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleDelete(provider.id)}
                                                            className="text-destructive hover:text-destructive"
                                                            title="Deactivate Provider"
                                                        >
                                                            <Trash2 className="h-4 w-4" />
                                                        </Button>
                                                    )}
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
