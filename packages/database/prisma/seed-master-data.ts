
import { PrismaClient } from '../src/generated/management-client'

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL
        }
    }
})

async function main() {
    console.log('🌱 Seeding Master Data...')

    // 1. Organization Types
    console.log('🏥 Seeding Organization Types...')
    const orgTypes = [
        {
            code: 'hospital',
            name: 'Hospital',
            description: 'Full-service medical facility with inpatient care.',
            defaultModules: ['inpatient_admission', 'outpatient', 'surgery', 'pharmacy', 'laboratory', 'billing', 'communication'],
            defaultSettings: { enable_emergency: true, enable_beds: true }
        },
        {
            code: 'diagnostic_center',
            name: 'Diagnostic Center',
            description: 'Specialized facility for Laboratory and Radiology services.',
            defaultModules: ['laboratory', 'billing', 'appointments', 'communication', 'queue_management'],
            defaultSettings: { enable_home_collection: true, enable_automation_interface: true }
        },
        {
            code: 'clinic',
            name: 'Clinic / Practice',
            description: 'Outpatient-focused medical practice.',
            defaultModules: ['outpatient', 'appointments', 'billing', 'telehealth'],
            defaultSettings: { enable_telehealth: true }
        }
    ]

    for (const type of orgTypes) {
        await prisma.organizationType.upsert({
            where: { code: type.code },
            update: type,
            create: type
        })
    }

    // 2. Timezones (Common ones)
    console.log('⏰ Seeding Timezones...')
    const timezones = [
        { identifier: 'Asia/Kolkata', label: '(GMT+05:30) Chennai, Kolkata, Mumbai, New Delhi', utcOffset: '+05:30' },
        { identifier: 'America/New_York', label: '(GMT-05:00) Eastern Time (US & Canada)', utcOffset: '-05:00' },
        { identifier: 'America/Los_Angeles', label: '(GMT-08:00) Pacific Time (US & Canada)', utcOffset: '-08:00' },
        { identifier: 'Europe/London', label: '(GMT+00:00) London, Edinburgh, Dublin', utcOffset: '+00:00' },
        { identifier: 'UTC', label: '(GMT+00:00) Coordinated Universal Time', utcOffset: '+00:00' }
    ]

    for (const tz of timezones) {
        await prisma.timezone.upsert({
            where: { identifier: tz.identifier },
            update: tz,
            create: tz
        })
    }

    // 3. Geography (Sample: India & US)
    console.log('🌍 Seeding Geography...')

    // India
    const india = await prisma.country.upsert({
        where: { code: 'IN' },
        update: {},
        create: { code: 'IN', name: 'India', phoneCode: '+91', currency: 'INR' }
    })

    const indiaStates = [
        { code: 'KA', name: 'Karnataka' },
        { code: 'MH', name: 'Maharashtra' },
        { code: 'DL', name: 'Delhi' },
        { code: 'TN', name: 'Tamil Nadu' }
    ]

    for (const state of indiaStates) {
        await prisma.state.upsert({
            where: { countryCode_code: { countryCode: 'IN', code: state.code } },
            update: {},
            create: { ...state, countryCode: 'IN' }
        })
    }

    // USA
    const usa = await prisma.country.upsert({
        where: { code: 'US' },
        update: {},
        create: { code: 'US', name: 'United States', phoneCode: '+1', currency: 'USD' }
    })

    const usaStates = [
        { code: 'NY', name: 'New York' },
        { code: 'CA', name: 'California' },
        { code: 'TX', name: 'Texas' }
    ]

    for (const state of usaStates) {
        await prisma.state.upsert({
            where: { countryCode_code: { countryCode: 'US', code: state.code } },
            update: {},
            create: { ...state, countryCode: 'US' }
        })
    }

    // 4. Subscription Plans (Linked to OrgTypes)
    console.log('💳 Seeding Subscription Plans...')

    const diagnosticType = await prisma.organizationType.findUnique({ where: { code: 'diagnostic_center' } })
    const hospitalType = await prisma.organizationType.findUnique({ where: { code: 'hospital' } })

    if (diagnosticType && hospitalType) {
        const plans = [
            {
                name: 'Diagnostic Starter',
                planType: 'basic',
                price: 99,
                currrency: 'USD',
                billingCycle: 'monthly',
                organizationTypeId: diagnosticType.id,
                includedModules: ['laboratory', 'billing', 'appointments'], // Basic set
                featureFlags: { has_whatsapp_bot: false, has_ai_analysis: false }
            },
            {
                name: 'Diagnostic Pro',
                planType: 'professional',
                price: 299,
                currency: 'USD',
                billingCycle: 'monthly',
                organizationTypeId: diagnosticType.id,
                includedModules: ['laboratory', 'billing', 'appointments', 'queue_management', 'communication'], // Full set
                featureFlags: { has_whatsapp_bot: true, has_ai_analysis: true }
            },
            {
                name: 'Hospital Enterprise',
                planType: 'enterprise',
                price: 999,
                currency: 'USD',
                billingCycle: 'monthly',
                organizationTypeId: hospitalType.id,
                includedModules: ['inpatient_admission', 'outpatient', 'surgery', 'pharmacy', 'laboratory', 'billing', 'communication'],
                featureFlags: { has_whatsapp_bot: true, has_ai_predictions: true }
            }
        ]

        for (const plan of plans) {
            await prisma.subscriptionPlan.upsert({
                where: { name: plan.name },
                update: {
                    organizationTypeId: plan.organizationTypeId,
                    includedModules: plan.includedModules,
                    featureFlags: plan.featureFlags
                },
                create: plan
            })
        }
    }

    console.log('✅ Master Data Seeding Complete!')
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
