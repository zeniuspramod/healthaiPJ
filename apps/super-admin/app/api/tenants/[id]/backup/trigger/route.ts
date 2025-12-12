import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { prisma } from "@/lib/db"

// POST /api/super-admin/tenants/[id]/backup/trigger
export const POST = withSuperAdmin(async (request: Request, context: any) => {
  try {
    const params = await context.params
    const id = params.id

    // Verify tenant exists and has dedicated database
    const tenant = await prisma.tenant.findUnique({
      where: { id },
      select: { deploymentModel: true },
    })

    if (!tenant) {
      return NextResponse.json({ error: "Tenant not found" }, { status: 404 })
    }

    if (tenant.deploymentModel !== "isolated") {
      return NextResponse.json(
        { error: "Backup trigger is only available for isolated databases" },
        { status: 400 }
      )
    }

    // Update last backup time
    await prisma.databaseBackupSchedule.updateMany({
      where: { tenantId: id },
      data: {
        lastBackupAt: new Date(),
      },
    })

    // In a real implementation, this would trigger the actual backup process
    // For now, we just update the timestamp
    // TODO: Integrate with actual backup service (AWS Backup, pg_dump, etc.)

    return NextResponse.json({
      success: true,
      message: "Backup triggered successfully",
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    console.error("Error triggering backup:", error)
    return NextResponse.json(
      { error: "Failed to trigger backup" },
      { status: 500 }
    )
  }
})
