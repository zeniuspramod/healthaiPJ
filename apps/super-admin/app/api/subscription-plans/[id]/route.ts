import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { SubscriptionPlanService } from "@/lib/services/subscription-plan-service"

// GET /api/subscription-plans/[id]
async function getSubscriptionPlan(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    const plan = await SubscriptionPlanService.getById(id)

    if (!plan) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Subscription plan not found' } },
        { status: 404 }
      )
    }

    // Transform the response
    const transformedPlan = {
      id: plan.id,
      name: plan.name,
      description: plan.description,
      planType: plan.planType,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      licenseTypes: plan.licenseTypes.map((pl: any) => ({
        id: pl.licenseType.id,
        key: pl.licenseType.key,
        name: pl.licenseType.name,
        description: pl.licenseType.description,
        category: pl.licenseType.category,
        quantity: pl.quantity
      })),
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString()
    }

    return NextResponse.json(transformedPlan)
  } catch (error) {
    console.error("Error fetching subscription plan:", error)
    return NextResponse.json(
      { error: { code: 'FETCH_ERROR', message: 'Failed to fetch subscription plan' } },
      { status: 500 }
    )
  }
}

// PUT /api/subscription-plans/[id]
async function updateSubscriptionPlan(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await request.json()

    // Validate required fields
    const requiredFields = ['name', 'planType', 'price', 'currency', 'billingCycle']
    for (const field of requiredFields) {
      if (body[field] === undefined || body[field] === null) {
        return NextResponse.json(
          { error: { code: 'VALIDATION_ERROR', message: `Missing required field: ${field}`, field } },
          { status: 400 }
        )
      }
    }

    // Validate planType
    const validPlanTypes = ['free', 'basic', 'professional', 'enterprise']
    if (!validPlanTypes.includes(body.planType)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid plan type. Must be one of: free, basic, professional, enterprise', field: 'planType' } },
        { status: 400 }
      )
    }

    // Validate billingCycle
    const validBillingCycles = ['monthly', 'quarterly', 'annual']
    if (!validBillingCycles.includes(body.billingCycle)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid billing cycle. Must be one of: monthly, quarterly, annual', field: 'billingCycle' } },
        { status: 400 }
      )
    }

    // Validate price is a number
    if (typeof body.price !== 'number' || body.price < 0) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Price must be a non-negative number', field: 'price' } },
        { status: 400 }
      )
    }

    // Use service layer to update plan
    const plan = await SubscriptionPlanService.update(id, {
      name: body.name,
      description: body.description,
      planType: body.planType,
      price: body.price,
      currency: body.currency,
      billingCycle: body.billingCycle,
      licenseTypeIds: body.licenseTypeIds || [],
      // Pass the new structures
      pricing: body.pricing,
      licenses: body.licenses
    })

    // Transform response
    const transformedPlan = {
      id: plan.id,
      name: plan.name,
      description: plan.description,
      planType: plan.planType,
      price: plan.price,
      currency: plan.currency,
      billingCycle: plan.billingCycle,
      licenseTypes: plan.licenseTypes.map((pl: any) => ({
        id: pl.licenseType.id,
        key: pl.licenseType.key,
        name: pl.licenseType.name,
        description: pl.licenseType.description,
        category: pl.licenseType.category,
        quantity: pl.quantity
      })),
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString()
    }

    return NextResponse.json(transformedPlan)
  } catch (error) {
    console.error("Error updating subscription plan:", error)
    const message = error instanceof Error ? error.message : 'Failed to update subscription plan'
    return NextResponse.json(
      { error: { code: 'UPDATE_ERROR', message } },
      { status: 500 }
    )
  }
}

// DELETE /api/subscription-plans/[id]
async function deleteSubscriptionPlan(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    await SubscriptionPlanService.delete(id)

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error deleting subscription plan:", error)
    const message = error instanceof Error ? error.message : 'Failed to delete subscription plan'
    return NextResponse.json(
      { error: { code: 'DELETE_ERROR', message } },
      { status: 500 }
    )
  }
}

export const GET = withSuperAdmin(getSubscriptionPlan)
export const PUT = withSuperAdmin(updateSubscriptionPlan)
export const DELETE = withSuperAdmin(deleteSubscriptionPlan)
