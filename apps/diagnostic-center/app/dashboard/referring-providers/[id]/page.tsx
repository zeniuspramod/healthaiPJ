"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { ArrowLeft, TrendingUp, DollarSign, Users, Clock, Phone, Mail, Building2, Edit } from "lucide-react"
import { Button, Badge } from "@healthai/ui"
import { Card, CardContent, CardHeader, CardTitle } from "@healthai/ui"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@healthai/ui"

interface ProviderStats {
    totalReferrals: number
    totalLabOrders: number
    totalImagingOrders: number
    totalRevenue: number
    totalLabRevenue: number
    totalImagingRevenue: number
    totalCommissionPaid: number
    totalCommissionPending: number
}

interface Provider {
    id: string
    type: string
    name: string
    phone: string
    email?: string
    hospitalName?: string
    address?: string
    city?: string
    state?: string
    commissionType: string
    commissionValue: number
    isActive: boolean
}

interface RecentReferral {
    id: string
    orderNumber: string
    patientName: string
    mrn: string
    orderDate: string
    amount: number
    commissionAmount: number
    status: string
}

export default function ProviderDetailsPage() {
    const params = useParams()
    const router = useRouter()
    const [provider, setProvider] = useState<Provider | null>(null)
    const [stats, setStats] = useState<ProviderStats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchProviderDetails()
    }, [params.id])

    const fetchProviderDetails = async () => {
        try {
            const res = await fetch(`/api/referring-providers/${params.id}`)
            if (res.ok) {
                const data = await res.json()
                setProvider(data.provider)
                setStats(data.stats)
            }
        } catch (error) {
            console.error('Error fetching provider details:', error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) {
        return <div className="p-6 text-center">Loading...</div>
    }

    if (!provider || !stats) {
        return <div className="p-6 text-center">Provider not found</div>
    }

    const commissionPending = stats.totalCommissionPending

    return (
        <div className="p-6 space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button variant="ghost" size="sm" onClick={() => router.back()}>
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">{provider.name}</h1>
                        <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline">
                                {provider.type.charAt(0).toUpperCase() + provider.type.slice(1)}
                            </Badge>
                            <Badge variant={provider.isActive ? "default" : "secondary"}>
                                {provider.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                        </div>
                    </div>
                </div>
                <Button onClick={() => router.push(`/dashboard/referring-providers/${provider.id}/edit`)}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Provider
                </Button>
            </div>

            {/* Contact Info */}
            <Card>
                <CardHeader>
                    <CardTitle>Contact Information</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <p className="text-xs text-muted-foreground">Phone</p>
                                <p className="font-medium">{provider.phone}</p>
                            </div>
                        </div>
                        {provider.email && (
                            <div className="flex items-center gap-2">
                                <Mail className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-xs text-muted-foreground">Email</p>
                                    <p className="font-medium">{provider.email}</p>
                                </div>
                            </div>
                        )}
                        {provider.hospitalName && (
                            <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-xs text-muted-foreground">Hospital/Clinic</p>
                                    <p className="font-medium">{provider.hospitalName}</p>
                                </div>
                            </div>
                        )}
                        <div>
                            <p className="text-xs text-muted-foreground">Commission</p>
                            <p className="font-medium">
                                {provider.commissionType === 'percentage'
                                    ? `${provider.commissionValue}%`
                                    : `₹${provider.commissionValue}`}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Referrals</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{stats.totalReferrals}</div>
                        <p className="text-xs text-muted-foreground">
                            Lab: {stats.totalLabOrders} • Imaging: {stats.totalImagingOrders}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                        <TrendingUp className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">₹{stats.totalRevenue.toLocaleString()}</div>
                        <p className="text-xs text-muted-foreground">
                            Lab: ₹{stats.totalLabRevenue.toLocaleString()} • Imaging: ₹{stats.totalImagingRevenue.toLocaleString()}
                        </p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Commission Paid</CardTitle>
                        <DollarSign className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            ₹{stats.totalCommissionPaid.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground">Settled</p>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Commission Pending</CardTitle>
                        <Clock className="h-4 w-4 text-orange-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-orange-600">
                            ₹{commissionPending.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground">To be paid</p>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Referrals - Placeholder for now */}
            <Card>
                <CardHeader>
                    <CardTitle>Recent Referrals</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground text-center py-8">
                        Referral history coming soon
                    </p>
                </CardContent>
            </Card>
        </div>
    )
}
