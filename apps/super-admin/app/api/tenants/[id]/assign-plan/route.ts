import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { SubscriptionPlanService } from "@/lib/services/subscription-plan-service"

// POST /api/tenants/[id]/assign-plan
async function assignPlanToTenant(request: Request, context: any) {
  try {
    const params = await context.params
    const tenantId = params.id
    const body = await request.json()

    // Validate required fields
    if (!body.planId) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Missing required field: planId', field: 'planId' } },
        { status: 400 }
      )
    }

    // Validate dates if provided
    let startDate: Date | undefined
    let endDate: Date | undefined

    if (body.startDate) {
      startDate = new Date(body.startDate)
      if (isNaN(startDate.getTime())) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Invalid start date format' } },
          { status: 400 }
        )
      }
    }

    if (body.endDate) {
      endDate = new Date(body.endDate)
      if (isNaN(endDate.getTime())) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: 'Invalid end date format' } },
          { status: 400 }
        )
      }
    }

    // Use service layer to assign plan
    const result = await SubscriptionPlanService.assignToTenant({
      tenantId,
      planId: body.planId,
      startDate,
      endDate,
      autoRenew: body.autoRenew
    })

    const subscription = result.subscription as any
    
    return NextResponse.json({
      subscription: {
        id: subscription.id,
        tenantId: subscription.tenantId,
        planId: subscription.planId || null,
        planName: subscription.planName,
        planType: subscription.planType,
        status: subscription.status,
        startDate: subscription.startDate.toISOString(),
        endDate: subscription.endDate?.toISOString(),
        price: subscription.price,
        currency: subscription.currency,
        billingCycle: subscription.billingCycle
      },
      assignedLicenses: result.assignedLicenses.map((license: any) => ({
        licenseTypeId: license.licenseTypeId,
        licenseTypeName: license.licenseName,
        quantity: license.quantity
      }))
    }, { status: 201 })
  } catch (error) {
    console.error("Error assigning plan to tenant:", error)
    const message = error instanceof Error ? error.message : 'Failed to assign plan to tenant'
    
    // Handle specific error cases
    if (message.includes('not found')) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message } },
        { status: 404 }
      )
    }
    
    if (message.includes('already has') || message.includes('must be')) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message } },
        { status: 400 }
      )
    }
    
    return NextResponse.json(
      { error: { code: 'ASSIGNMENT_ERROR', message } },
      { status: 500 }
    )
  }
}

export const POST = withSuperAdmin(assignPlanToTenant)
