
import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"

export async function GET(req: NextRequest) {
    const session = await auth()
    if (!session || !session.user || !session.user.tenantId) {
        return new NextResponse("Unauthorized", { status: 401 })
    }

    try {
        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        const todayStart = new Date()
        todayStart.setHours(0, 0, 0, 0)

        const todayEnd = new Date()
        todayEnd.setHours(23, 59, 59, 999)

        // 1. Today's Appointments
        const todayAppointments = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: { // Correct field name
                    gte: todayStart,
                    lte: todayEnd
                },
                status: { not: 'cancelled' } // Lowercase
            }
        })

        // 2. Completed Today (Appointments or Orders)
        const completedToday = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: { // Correct field name
                    gte: todayStart,
                    lte: todayEnd
                },
                status: 'completed' // Lowercase
            }
        })

        // 3. Pending Results (LabOrders with status pending/processing)
        const pendingResults = await db.labOrder.count({
            where: {
                tenantId: session.user.tenantId,
                status: { in: ['pending', 'processing'] } // Lowercase
            }
        })

        // 4. Sample Collection (Queue items in waiting/sampling for collection)
        // Assuming queue logic or lab order status implies collection needed
        // For simplicity, checking LabOrders in pending status
        const sampleCollection = await db.labOrder.count({
            where: {
                tenantId: session.user.tenantId,
                status: 'pending' // Lowercase
            }
        })

        // 5. Total Patients
        const totalPatients = await db.patient.count({
            where: {
                tenantId: session.user.tenantId
            }
        })

        // 6. Revenue Calculation
        const revenue = {
            today: 0,
            week: 0,
            month: 0
        }

        // Helper to sum payments
        const sumPayments = async (start: Date, end: Date) => {
            const payments = await db.payment.aggregate({
                where: {
                    tenantId: session.user.tenantId,
                    createdAt: {
                        gte: start,
                        lte: end
                    },
                    paymentStatus: 'PAID' // Enum value
                },
                _sum: {
                    paidAmount: true // Sum paidAmount, not amount
                }
            })
            return payments._sum.paidAmount || 0
        }

        const weekStart = new Date()
        weekStart.setDate(weekStart.getDate() - 7)

        const monthStart = new Date()
        monthStart.setMonth(monthStart.getMonth() - 1)

        revenue.today = await sumPayments(todayStart, todayEnd)
        revenue.week = await sumPayments(weekStart, todayEnd) // Rolling week
        revenue.month = await sumPayments(monthStart, todayEnd) // Rolling month


        return NextResponse.json({
            todayAppointments,
            pendingResults,
            sampleCollection,
            totalPatients,
            completedToday,
            revenue
        })

    } catch (error: any) {
        console.error("Error fetching dashboard stats:", error)
        return new NextResponse(error.message, { status: 500 })
    }
}
