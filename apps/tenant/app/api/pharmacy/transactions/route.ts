import { NextResponse } from "next/server"
import { auth } from "@/auth"
import { withLicense } from "@/lib/middleware/license-validation"
import { TenantPharmacyService } from "@/lib/services/tenant-pharmacy-service"

export const GET = withLicense("pharmacy", async (req: Request) => {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const transactions = await TenantPharmacyService.getTransactions(session.user.tenantId)

    return NextResponse.json(transactions)
  } catch (error) {
    console.error("[TRANSACTIONS_GET]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
})

export const POST = withLicense("pharmacy", async (req: Request) => {
  try {
    const session = await auth()
    if (!session) {
      return new NextResponse("Unauthorized", { status: 401 })
    }

    const body = await req.json()
    const { patientId, items, totalAmount } = body

    if (!patientId || !items || !totalAmount) {
      return new NextResponse("Missing required fields", { status: 400 })
    }

    const invoice = await TenantPharmacyService.createTransaction(session.user.tenantId, {
      patientId,
      items,
      totalAmount: parseFloat(totalAmount),
    })

    return NextResponse.json(invoice)
  } catch (error) {
    console.error("[TRANSACTIONS_POST]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
})
