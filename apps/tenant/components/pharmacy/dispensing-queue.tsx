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
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/components/ui/use-toast"
import { CheckCircle2, Clock } from "lucide-react"

interface PrescriptionOrder {
    id: string
    medication: {
        name: string
        stockQuantity: number
    }
    quantity: number
    status: string
    createdAt: string
    prescription: {
        medicalRecord: {
            patient: {
                firstName: string
                lastName: string
            }
            doctor: {
                firstName: string
                lastName: string
            }
        }
    }
}

export function DispensingQueue() {
    const { toast } = useToast()
    const [orders, setOrders] = useState<PrescriptionOrder[]>([])
    const [loading, setLoading] = useState(true)
    const [processingId, setProcessingId] = useState<string | null>(null)

    useEffect(() => {
        fetchOrders()
    }, [])

    const fetchOrders = async () => {
        try {
            const res = await fetch("/api/pharmacy/dispense")
            const data = await res.json()
            setOrders(data)
        } catch (error) {
            console.error("Failed to fetch orders", error)
        } finally {
            setLoading(false)
        }
    }

    const handleDispense = async (orderId: string) => {
        setProcessingId(orderId)
        try {
            const res = await fetch("/api/pharmacy/dispense", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ orderId }),
            })

            if (!res.ok) {
                const error = await res.text()
                throw new Error(error)
            }

            toast({
                title: "Dispensed successfully",
                description: "Prescription has been processed and stock updated.",
            })

            fetchOrders()
        } catch (error) {
            toast({
                title: "Dispensing failed",
                description: "Could not process the order. Check stock levels.",
                variant: "destructive",
            })
        } finally {
            setProcessingId(null)
        }
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Dispensing Queue</CardTitle>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Patient</TableHead>
                            <TableHead>Medication</TableHead>
                            <TableHead>Qty</TableHead>
                            <TableHead>Doctor</TableHead>
                            <TableHead>Stock</TableHead>
                            <TableHead>Action</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {orders.map((order) => (
                            <TableRow key={order.id}>
                                <TableCell>
                                    {new Date(order.createdAt).toLocaleDateString()}
                                </TableCell>
                                <TableCell>
                                    {order.prescription.medicalRecord.patient.firstName}{" "}
                                    {order.prescription.medicalRecord.patient.lastName}
                                </TableCell>
                                <TableCell>{order.medication.name}</TableCell>
                                <TableCell>{order.quantity}</TableCell>
                                <TableCell>
                                    Dr. {order.prescription.medicalRecord.doctor.firstName}{" "}
                                    {order.prescription.medicalRecord.doctor.lastName}
                                </TableCell>
                                <TableCell>
                                    <Badge
                                        variant={
                                            order.medication.stockQuantity >= order.quantity
                                                ? "default"
                                                : "destructive"
                                        }
                                    >
                                        {order.medication.stockQuantity}
                                    </Badge>
                                </TableCell>
                                <TableCell>
                                    <Button
                                        size="sm"
                                        onClick={() => handleDispense(order.id)}
                                        disabled={
                                            processingId === order.id ||
                                            order.medication.stockQuantity < order.quantity
                                        }
                                    >
                                        {processingId === order.id ? (
                                            <Clock className="mr-2 h-4 w-4 animate-spin" />
                                        ) : (
                                            <CheckCircle2 className="mr-2 h-4 w-4" />
                                        )}
                                        Dispense
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                        {orders.length === 0 && !loading && (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                    No pending prescriptions.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}
