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

    const { searchParams } = new URL(req.url)
    const search = searchParams.get("search")
    const category = searchParams.get("category")
    const lowStock = searchParams.get("lowStock") === "true"
    const page = parseInt(searchParams.get("page") || "1")
    const limit = parseInt(searchParams.get("limit") || "20")

    const result = await TenantPharmacyService.findManyMedications(session.user.tenantId, {
      search: search || undefined,
      category: category || undefined,
      lowStock,
      page,
      limit,
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error("[MEDICATIONS_GET]", error)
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
    const { name, genericName, category, manufacturer, dosageForm, strength, unitPrice, stockQuantity, reorderLevel } =
      body

    if (!name || !category || !unitPrice || !stockQuantity) {
      return new NextResponse("Missing required fields", { status: 400 })
    }

    const medication = await TenantPharmacyService.createMedication(session.user.tenantId, {
      name,
      genericName,
      category,
      manufacturer,
      dosageForm,
      strength,
      price: parseFloat(unitPrice),
      stock: parseInt(stockQuantity),
      reorderLevel: parseInt(reorderLevel),
    })

    return NextResponse.json(medication)
  } catch (error) {
    console.error("[MEDICATIONS_POST]", error)
    return new NextResponse("Internal Error", { status: 500 })
  }
})
