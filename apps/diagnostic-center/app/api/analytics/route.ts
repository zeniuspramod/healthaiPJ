import { NextRequest, NextResponse } from "next/server"
import { getServerSession } from "next-auth"
import { authOptions } from "@/auth"
import { getDiagnosticTenantContext } from "@healthai/database"
import { subDays } from "date-fns"

export async function GET(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions)
        if (!session?.user?.tenantId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        const { searchParams } = new URL(request.url)
        const startDate = searchParams.get("startDate") ? new Date(searchParams.get("startDate")!) : subDays(new Date(), 30)
        const endDate = searchParams.get("endDate") ? new Date(searchParams.get("endDate")!) : new Date()

        const { db } = await getDiagnosticTenantContext(session.user.tenantId)

        // Revenue stats
        const payments = await db.payment.aggregate({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: startDate,
                    lte: endDate,
                },
                paymentStatus: "COMPLETED",
            },
            _sum: {
                paidAmount: true,
            },
        })

        const todayPayments = await db.payment.aggregate({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: new Date(new Date().setHours(0, 0, 0, 0)),
                },
                paymentStatus: "COMPLETED",
            },
            _sum: {
                paidAmount: true,
            },
        })

        const weekPayments = await db.payment.aggregate({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: subDays(new Date(), 7),
                },
                paymentStatus: "COMPLETED",
            },
            _sum: {
                paidAmount: true,
            },
        })

        // Test stats
        const totalTests = await db.labOrder.count({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: startDate,
                    lte: endDate,
                },
            },
        })

        const todayTests = await db.labOrder.count({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: new Date(new Date().setHours(0, 0, 0, 0)),
                },
            },
        })

        // Patient stats
        const totalPatients = await db.patient.count({
            where: {
                tenantId: session.user.tenantId,
            },
        })

        const newPatients = await db.patient.count({
            where: {
                tenantId: session.user.tenantId,
                createdAt: {
                    gte: startDate,
                    lte: endDate,
                },
            },
        })

        // Appointment stats
        const totalAppointments = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: {
                    gte: startDate,
                    lte: endDate,
                },
            },
        })

        const completedAppointments = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: {
                    gte: startDate,
                    lte: endDate,
                },
                status: "completed",
            },
        })

        const pendingAppointments = await db.appointment.count({
            where: {
                tenantId: session.user.tenantId,
                appointmentDate: {
                    gte: new Date(),
                },
                status: {
                    in: ["scheduled", "confirmed"],
                },
            },
        })

        return NextResponse.json({
            revenue: {
                today: todayPayments._sum.paidAmount || 0,
                week: weekPayments._sum.paidAmount || 0,
                month: payments._sum.paidAmount || 0,
                growth: 15.5, // TODO: Calculate actual growth
            },
            tests: {
                total: totalTests,
                today: todayTests,
                growth: 8.2, // TODO: Calculate actual growth
            },
            patients: {
                total: totalPatients,
                new: newPatients,
                growth: 12.3, // TODO: Calculate actual growth
            },
            appointments: {
                total: totalAppointments,
                completed: completedAppointments,
                pending: pendingAppointments,
            },
        })
    } catch (error) {
        console.error("Error fetching analytics:", error)
        return NextResponse.json(
            { error: "Failed to fetch analytics" },
            { status: 500 }
        )
    }
}
