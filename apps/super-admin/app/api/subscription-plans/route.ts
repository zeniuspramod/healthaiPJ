import { NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { SubscriptionPlanService } from "@/lib/services/subscription-plan-service"

// GET /api/subscription-plans
async function getSubscriptionPlans(request: Request, context: any) {
  try {
    const url = new URL(request.url)
    const available = url.searchParams.get('available')
    const page = parseInt(url.searchParams.get('page') || '1')
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20')

    const organizationTypeId = url.searchParams.get('organizationTypeId')

    // Use service layer to fetch plans
    const plans = await SubscriptionPlanService.getAll({
      available: available === 'true',
      organizationTypeId: organizationTypeId || undefined
    })

    // Transform the response to include pricing and details
    const transformedPlans = plans.map((plan: any) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      planType: plan.planType,
      // Legacy Fields
      price: plan.price,
      currency: plan.currency,

      billingCycle: plan.billingCycle,
      // New Fields
      pricing: plan.pricing, // [{ countryCode, currency, price }, ...]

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
    }))

    // Apply pagination
    const total = transformedPlans.length
    const totalPages = Math.ceil(total / pageSize)
    const startIndex = (page - 1) * pageSize
    const endIndex = startIndex + pageSize
    const paginatedPlans = transformedPlans.slice(startIndex, endIndex)

    return NextResponse.json({
      plans: paginatedPlans,
      total,
      page,
      pageSize,
      totalPages
    })
  } catch (error) {
    console.error("Error fetching subscription plans:", error)
    return NextResponse.json(
      { error: { code: 'FETCH_ERROR', message: 'Failed to fetch subscription plans' } },
      { status: 500 }
    )
  }
}

// POST /api/subscription-plans
async function createSubscriptionPlan(request: Request, context: any) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!body.name) {
      return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Name is required' } }, { status: 400 });
    }

    // Validate pricing
    if (!body.pricing && body.price === undefined) {
      return NextResponse.json({ error: { code: 'VALIDATION_ERROR', message: 'Price or Pricing configuration is required' } }, { status: 400 });
    }

    // Validate planType
    const validPlanTypes = ['free', 'basic', 'professional', 'enterprise']
    if (!validPlanTypes.includes(body.planType)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid plan type', field: 'planType' } },
        { status: 400 }
      )
    }

    // Validate billingCycle
    const validBillingCycles = ['monthly', 'quarterly', 'annual']
    if (!validBillingCycles.includes(body.billingCycle)) {
      return NextResponse.json(
        { error: { code: 'VALIDATION_ERROR', message: 'Invalid billing cycle', field: 'billingCycle' } },
        { status: 400 }
      )
    }

    // Use service layer to create plan
    // Service handles mapping of legacy fields and validation of pricing array
    const plan = await SubscriptionPlanService.create({
      name: body.name,
      description: body.description,
      planType: body.planType,
      billingCycle: body.billingCycle,

      // New Structures
      pricing: body.pricing,
      licenses: body.licenses, // [{ licenseTypeId, quantity }]

      // Legacy/Fallback
      price: body.price,
      currency: body.currency,
      licenseTypeIds: body.licenseTypeIds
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
      pricing: plan.pricing,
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

    return NextResponse.json(transformedPlan, { status: 201 })
  } catch (error) {
    console.error("Error creating subscription plan:", error)
    const message = error instanceof Error ? error.message : 'Failed to create subscription plan'
    return NextResponse.json(
      { error: { code: 'CREATION_ERROR', message } },
      { status: 500 }
    )
  }
}

export const GET = withSuperAdmin(getSubscriptionPlans)
export const POST = withSuperAdmin(createSubscriptionPlan)
