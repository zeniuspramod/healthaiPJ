import { NextRequest, NextResponse } from 'next/server'
import { withSuperAdmin } from '@/lib/super-admin-auth'
import { SubscriptionService } from '@/lib/services/subscription-service'
import { AuditService } from '@healthai/services'
import { prisma } from '@/lib/db'

// GET /api/super-admin/subscriptions - List subscriptions
export const GET = withSuperAdmin(async (request: NextRequest) => {
    try {
        const searchParams = request.nextUrl.searchParams
        const status = searchParams.get('status') || undefined
        const tenantId = searchParams.get('tenantId') || undefined
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '20')

        const where: any = {}
        if (status) where.status = status
        if (tenantId) where.tenantId = tenantId

        // Get total count for pagination
        const total = await prisma.subscription.count({ where })

        // Get paginated subscriptions
        const subscriptions = await prisma.subscription.findMany({
            where,
            include: {
                tenant: {
                    select: {
                        id: true,
                        name: true,
                        email: true,
                    },
                },
                licenses: {
                    include: {
                        licenseType: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
            skip: (page - 1) * pageSize,
            take: pageSize,
        })

        return NextResponse.json({
            subscriptions,
            total,
            page,
            pageSize,
            totalPages: Math.ceil(total / pageSize),
        })
    } catch (error) {
        console.error('Error fetching subscriptions:', error)
        return NextResponse.json(
            { error: { code: 'INTERNAL_ERROR', message: 'Failed to fetch subscriptions' } },
            { status: 500 }
        )
    }
})

// POST /api/super-admin/subscriptions - Create subscription
export const POST = withSuperAdmin(async (request: NextRequest, context: any) => {
    try {
        const body = await request.json()

        // Validate required fields
        const requiredFields = ['tenantId', 'planName', 'planType', 'price', 'currency', 'startDate', 'endDate', 'billingCycle']
        for (const field of requiredFields) {
            if (body[field] === undefined || body[field] === null || body[field] === '') {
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
                { error: { code: 'VALIDATION_ERROR', message: `Invalid planType. Must be one of: ${validPlanTypes.join(', ')}`, field: 'planType' } },
                { status: 400 }
            )
        }

        // Validate price
        if (typeof body.price !== 'number' || body.price < 0) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: 'Price must be a non-negative number', field: 'price' } },
                { status: 400 }
            )
        }

        // Validate currency
        const validCurrencies = ['USD', 'EUR', 'GBP', 'CAD', 'AUD']
        if (!validCurrencies.includes(body.currency)) {
            return NextResponse.json(
                { error: { code: 'VALIDATION_ERROR', message: `Invalid currency. Must be one of: ${validCurrencies.join(', ')}`, field: 'currency' } },
                { status: 400 }
            )
        }

        const subscription = await SubscriptionService.createSubscription({
            tenantId: body.tenantId,
            planName: body.planName,
            planType: body.planType,
            price: body.price,
            currency: body.currency,
            startDate: new Date(body.startDate),
            endDate: new Date(body.endDate),
            autoRenew: body.autoRenew || false,
            billingCycle: body.billingCycle,
            licenses: body.licenses, // Pass full license objects with quantities
        })

        // Log the action
        await AuditService.logSubscriptionCreation(
            context.session.user.id,
            subscription,
            request.headers.get('x-forwarded-for') || undefined,
            request.headers.get('user-agent') || undefined
        )

        return NextResponse.json(subscription, { status: 201 })
    } catch (error) {
        console.error('Error creating subscription:', error)
        const message = error instanceof Error ? error.message : 'Failed to create subscription'
        return NextResponse.json({ error: { code: 'CREATION_ERROR', message } }, { status: 400 })
    }
})
