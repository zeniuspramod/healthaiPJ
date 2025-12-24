
const { PrismaClient } = require('./packages/database/src/generated/management-client')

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

    // 3. Geography (Full List matching Wizard)
    console.log('🌍 Seeding Geography...')

    const countries = [
        { code: 'US', name: 'United States', phoneCode: '+1', currency: 'USD' },
        { code: 'IN', name: 'India', phoneCode: '+91', currency: 'INR' },
        { code: 'CA', name: 'Canada', phoneCode: '+1', currency: 'CAD' },
        { code: 'GB', name: 'United Kingdom', phoneCode: '+44', currency: 'GBP' }, // UK code is GB in ISO
        { code: 'AU', name: 'Australia', phoneCode: '+61', currency: 'AUD' }
    ]

    for (const c of countries) {
        await prisma.country.upsert({
            where: { code: c.code },
            update: {},
            create: c
        })
    }

    const stateMap = {
        'US': [
            'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut', 'Delaware', 'Florida', 'Georgia',
            'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland',
            'Massachusetts', 'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire', 'New Jersey',
            'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina',
            'South Dakota', 'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia', 'Wisconsin', 'Wyoming'
        ],
        'CA': [
            'Alberta', 'British Columbia', 'Manitoba', 'New Brunswick', 'Newfoundland and Labrador', 'Northwest Territories', 'Nova Scotia', 'Nunavut', 'Ontario', 'Prince Edward Island', 'Quebec', 'Saskatchewan', 'Yukon'
        ],
        'GB': [ // UK
            'England', 'Scotland', 'Wales', 'Northern Ireland'
        ],
        'AU': [
            'Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'
        ],
        'IN': [
            'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
        ]
    }

    for (const [countryCode, states] of Object.entries(stateMap)) {
        console.log(`__ Seeding states for ${countryCode}...`)
        for (const stateName of states) {
            // Generate a simple code if not provided (e.g., first 2-3 chars uppercase, or just use name as code for simplicity if allowed)
            // Schema requires 'code'. For US 'Alabama' -> 'AL' is proper but I don't have the map handy. 
            // The Wizard uses FULL NAMES as values for states (e.g. value="Alabama").
            // So I will use the State Name as the Code as well to align with Wizard's value expectation.
            // Wait, Wizard SelectItem value={state} where state is "Alabama".
            // So the DB 'code' should probably be the name? Or should I make up a code?
            // To match Wizard which passes full name, I'll store Name in Code or just use Name.
            // But 'code' field is typically short.
            // However, `basic-details-step.tsx` has `COUNTRY_STATES` as string arrays of names.
            // If I store "Alabama" as code, it fits string.

            await prisma.state.upsert({
                where: { countryCode_code: { countryCode, code: stateName } }, // Using Name as Code for now to match Wizard
                update: { name: stateName },
                create: {
                    code: stateName,
                    name: stateName,
                    countryCode
                }
            })
        }
    }

    // 4. Subscription Plans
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
                includedModules: ['laboratory', 'billing', 'appointments'],
                featureFlags: { has_whatsapp_bot: false, has_ai_analysis: false }
            },
            {
                name: 'Diagnostic Pro',
                planType: 'professional',
                price: 299,
                currency: 'USD',
                billingCycle: 'monthly',
                organizationTypeId: diagnosticType.id,
                includedModules: ['laboratory', 'billing', 'appointments', 'queue_management', 'communication'],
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
            // Simple upsert based on name
            await prisma.subscriptionPlan.upsert({
                where: { name: plan.name },
                update: {
                    organizationTypeId: plan.organizationTypeId,
                    includedModules: plan.includedModules,
                    featureFlags: plan.featureFlags
                },
                create: {
                    name: plan.name,
                    planType: plan.planType,
                    price: plan.price,
                    currency: plan.currency || 'USD',
                    billingCycle: plan.billingCycle,
                    organizationTypeId: plan.organizationTypeId,
                    includedModules: plan.includedModules,
                    featureFlags: plan.featureFlags
                }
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
