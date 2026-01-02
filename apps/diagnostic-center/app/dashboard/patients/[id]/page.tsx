
"use client"

import { useEffect, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import {
    Button,
    Card, CardContent, CardHeader, CardTitle,
    Tabs, TabsContent, TabsList, TabsTrigger,
    Badge,
    Avatar, AvatarFallback, AvatarImage
} from "@healthai/ui"
import {
    User, Phone, MapPin, Calendar, Activity,
    FileText, Users, ArrowLeft, Plus, Clock, AlertCircle
} from "lucide-react"
import { format } from "date-fns"

export default function PatientProfilePage() {
    const params = useParams()
    const router = useRouter()
    const [patient, setPatient] = useState<any>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        if (params.id) {
            fetchPatient(params.id as string)
        }
    }, [params.id])

    const fetchPatient = async (id: string) => {
        setLoading(true)
        try {
            const res = await fetch(`/api/patients/${id}`)
            if (res.ok) {
                const data = await res.json()
                setPatient(data)
            }
        } catch (error) {
            console.error("Failed to load patient", error)
        } finally {
            setLoading(false)
        }
    }

    if (loading) return <div className="p-8 text-center">Loading patient profile...</div>
    if (!patient) return <div className="p-8 text-center text-destructive">Patient not found</div>

    return (
        <div className="space-y-6 p-8">
            <div className="flex items-center gap-4">
                <Button variant="ghost" onClick={() => router.back()}>
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                </Button>
                <div className="flex-1">
                    <h1 className="text-3xl font-bold tracking-tight">{patient.firstName} {patient.lastName}</h1>
                    <div className="flex items-center gap-2 text-muted-foreground">
                        <Badge variant="outline" className="font-mono">MRN: {patient.mrn}</Badge>
                        <span>•</span>
                        <span>{patient.gender}, {patient.age !== null ? patient.age : (patient.dateOfBirth ? new Date().getFullYear() - new Date(patient.dateOfBirth).getFullYear() : "?")} yrs</span>
                    </div>
                </div>
                <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    New Order
                </Button>
            </div>

            <div className="grid gap-6 md:grid-cols-[300px_1fr]">
                {/* Sidebar Info */}
                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Contact Info</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center gap-3">
                                <Phone className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm font-medium">Phone</p>
                                    <p className="text-sm text-muted-foreground">{patient.phone}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <MapPin className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm font-medium">Address</p>
                                    <p className="text-sm text-muted-foreground">
                                        {patient.addressLine1 ? (
                                            <>
                                                {patient.addressLine1}<br />
                                                {patient.city}
                                            </>
                                        ) : "No address provided"}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <Calendar className="h-4 w-4 text-muted-foreground" />
                                <div>
                                    <p className="text-sm font-medium">DOB</p>
                                    <p className="text-sm text-muted-foreground">
                                        {patient.dateOfBirth ? format(new Date(patient.dateOfBirth), "PP") : "N/A"}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Family Members Card */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center justify-between">
                                Family
                                <Badge variant="secondary">{patient.familyMembers?.length || 0}</Badge>
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            {patient.familyMembers && patient.familyMembers.length > 0 ? (
                                <div className="space-y-3">
                                    {patient.familyMembers.map((member: any) => (
                                        <div
                                            key={member.id}
                                            className="flex items-center justify-between p-2 rounded-lg hover:bg-muted cursor-pointer border"
                                            onClick={() => router.push(`/dashboard/patients/${member.id}`)}
                                        >
                                            <div className="flex items-center gap-3">
                                                <Avatar className="h-8 w-8">
                                                    <AvatarFallback>{member.firstName[0]}</AvatarFallback>
                                                </Avatar>
                                                <div>
                                                    <p className="text-sm font-medium leading-none">{member.firstName}</p>
                                                    <p className="text-xs text-muted-foreground mt-1">{member.gender}, {member.age}y</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">No other family members linked to this number.</p>
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Main Content Tabs */}
                <Tabs defaultValue="orders" className="w-full">
                    <TabsList>
                        <TabsTrigger value="orders">Lab Orders</TabsTrigger>
                        <TabsTrigger value="results">Results & Reports</TabsTrigger>
                        <TabsTrigger value="appointments">Appointments</TabsTrigger>
                    </TabsList>

                    <TabsContent value="orders" className="mt-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Recent Orders</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {patient.labOrders && patient.labOrders.length > 0 ? (
                                    <div className="space-y-4">
                                        {patient.labOrders.map((order: any) => (
                                            <div key={order.id} className="flex items-center justify-between border-b last:border-0 pb-4 last:pb-0">
                                                <div>
                                                    <div className="flex items-center gap-2">
                                                        <span className="font-medium text-sm">#{order.orderNumber || "ORD-000"}</span>
                                                        <Badge variant={order.status === 'completed' ? 'default' : 'secondary'}>
                                                            {order.status}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-sm text-muted-foreground mt-1">
                                                        {format(new Date(order.createdAt), "PPP p")}
                                                    </p>
                                                    <div className="flex gap-1 mt-2 flex-wrap">
                                                        {order.items?.map((item: any) => (
                                                            <Badge key={item.id} variant="outline" className="text-xs font-normal">
                                                                {item.name}
                                                            </Badge>
                                                        ))}
                                                    </div>
                                                </div>
                                                <Button variant="ghost" size="sm">View</Button>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="text-center py-8 text-muted-foreground">
                                        <FileText className="h-8 w-8 mx-auto mb-2 opacity-20" />
                                        No lab orders found
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="results" className="mt-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Test Reports</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {/* Similar list logic but focused on results/pdfs */}
                                <p className="text-sm text-muted-foreground">Detailed report view integration pending.</p>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    <TabsContent value="appointments" className="mt-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Appointment History</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-sm text-muted-foreground">No appointments scheduled.</p>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>
            </div>
        </div>
    )
}
