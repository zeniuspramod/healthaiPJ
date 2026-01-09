/**
 * MASTER SEED FILE FOR HEALTHAI PLATFORM
 * 
 * This comprehensive seed file includes:
 * - Organization Types
 * - Timezones
 * - Geography (Countries & States - ALL)
 * - Subscription Plans
 * - Super Admin Accounts
 * - Specialties
 * - License Types
 * - Integration Templates (29 comprehensive templates)
 * - WhatsApp Templates
 * 
 * Run with: node master-seed.js
 */

const { PrismaClient } = require('./packages/database/src/generated/management-client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient({
    datasources: {
        db: {
            url: process.env.MANAGEMENT_DATABASE_URL
        }
    }
})

async function main() {
    console.log('🌱 Starting MASTER Seed...\n')

    // ============================================
    // 1. ORGANIZATION TYPES
    // ============================================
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
            name: 'Clinic',
            description: 'Outpatient-focused medical practice.',
            defaultModules: ['outpatient', 'appointments', 'billing', 'telehealth'],
            defaultSettings: { enable_telehealth: true }
        },
        {
            code: 'practice',
            name: 'Practice',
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
    console.log(`✅ Created ${orgTypes.length} organization types\n`)

    // ============================================
    // 2. TIMEZONES
    // ============================================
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
    console.log(`✅ Created ${timezones.length} timezones\n`)

    // ============================================
    // 3. GEOGRAPHY (COMPLETE)
    // ============================================
    console.log('🌍 Seeding Geography...')

    const countries = [
        { code: 'US', name: 'United States', phoneCode: '+1', currency: 'USD' },
        { code: 'IN', name: 'India', phoneCode: '+91', currency: 'INR' },
        { code: 'CA', name: 'Canada', phoneCode: '+1', currency: 'CAD' },
        { code: 'GB', name: 'United Kingdom', phoneCode: '+44', currency: 'GBP' },
        { code: 'AU', name: 'Australia', phoneCode: '+61', currency: 'AUD' }
    ]

    for (const c of countries) {
        await prisma.country.upsert({
            where: { code: c.code },
            update: {},
            create: c
        })
    }
    console.log(`✅ Created ${countries.length} countries`)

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
        'GB': [
            'England', 'Scotland', 'Wales', 'Northern Ireland'
        ],
        'AU': [
            'Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia'
        ],
        'IN': [
            'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
        ]
    }

    let totalStates = 0
    for (const [countryCode, states] of Object.entries(stateMap)) {
        for (const stateName of states) {
            await prisma.state.upsert({
                where: { countryCode_code: { countryCode, code: stateName } },
                update: { name: stateName },
                create: {
                    code: stateName,
                    name: stateName,
                    countryCode
                }
            })
            totalStates++
        }
    }
    console.log(`✅ Created ${totalStates} states\n`)

    // ============================================
    // 4. SUBSCRIPTION PLANS
    // ============================================
    console.log('💳 Seeding Subscription Plans...')

    const diagnosticType = await prisma.organizationType.findUnique({ where: { code: 'diagnostic_center' } })
    const hospitalType = await prisma.organizationType.findUnique({ where: { code: 'hospital' } })

    const plans = [
        {
            name: 'Diagnostic Starter',
            planType: 'basic',
            price: 99,
            currency: 'USD',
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
        },
        {
            name: 'Trial Plan',
            planType: 'free',
            price: 0,
            currency: 'USD',
            billingCycle: 'monthly',
            organizationTypeId: diagnosticType.id,
            includedModules: ['laboratory', 'billing', 'appointments'],
            featureFlags: { trial_duration_days: 30 }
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
    console.log(`✅ Created ${plans.length} subscription plans\n`)

    // ============================================
    // 5. SUPER ADMIN ACCOUNTS
    // ============================================
    console.log('🛡️  Seeding Super Admin Accounts...')

    const hashedPassword = await bcrypt.hash('Admin@123', 10)

    const sap = await prisma.superAdmin.upsert({
        where: { email: 'superadmin@healthai.com' },
        update: {
            // password: hashedPassword,
            isActive: true,
            role: 'super_admin'
        },
        create: {
            email: 'superadmin@healthai.com',
            //  password: hashedPassword,
            firstName: 'Super',
            lastName: 'Admin',
            role: 'super_admin',
            isActive: true
        }
    })

    // Create AuthIdentity for Super Admin
    await prisma.authIdentity.upsert({
        where: { email: 'superadmin@healthai.com' },
        update: {
            passwordHash: hashedPassword,
            isActive: true
        },
        create: {
            email: 'superadmin@healthai.com',
            passwordHash: hashedPassword,
            isActive: true,
            isEmailVerified: true,
            userId: sap.id,
            portal: 'super_admin',
            role: 'super_admin'
        }
    })
    console.log('   ✓ Super Admin (superadmin@healthai.com / Admin@123)')

    // System Service Account
    try {
        await prisma.superAdmin.upsert({
            where: { id: 'system-service' },
            update: {
                email: 'system@healthai.platform',
                isActive: true
            },
            create: {
                id: 'system-service',
                email: 'system@healthai.platform',
                // password: await bcrypt.hash('system-service-secure-key-123', 10),
                firstName: 'System',
                lastName: 'Service',
                role: 'super_admin',
                isActive: true
            }
        })
        console.log('   ✓ System Service Account (system-service)\n')
    } catch (e) {
        await prisma.superAdmin.upsert({
            where: { email: 'system@healthai.platform' },
            update: { isActive: true },
            create: {
                email: 'system@healthai.platform',
                //  password: await bcrypt.hash('system-service-secure-key-123', 10),
                firstName: 'System',
                lastName: 'Service',
                role: 'super_admin',
                isActive: true
            }
        })
        console.log('   ✓ System Service Account (auto-ID)\n')
    }

    // Get super admin for integration templates
    const superAdmin = await prisma.superAdmin.findFirst()

    // ============================================
    // 6. SPECIALTIES
    // ============================================
    console.log('🏥 Seeding Specialties...')
    const specialties = [
        { name: 'Cardiology', description: 'Heart and cardiovascular system' },
        { name: 'Neurology', description: 'Brain and nervous system' },
        { name: 'Orthopedics', description: 'Bones, joints, and muscles' },
        { name: 'Pediatrics', description: 'Children and adolescents' },
        { name: 'Dermatology', description: 'Skin, hair, and nails' },
        { name: 'Oncology', description: 'Cancer treatment' },
        { name: 'Radiology', description: 'Medical imaging' },
        { name: 'Psychiatry', description: 'Mental health' },
        { name: 'General Practice', description: 'Primary care' },
        { name: 'Emergency Medicine', description: 'Emergency care' },
    ]

    for (const specialty of specialties) {
        await prisma.specialty.upsert({
            where: { name: specialty.name },
            update: {},
            create: {
                name: specialty.name,
                description: specialty.description,
                isActive: true,
            },
        })
    }
    console.log(`✅ Created ${specialties.length} specialties\n`)

    // ============================================
    // 7. LICENSE TYPES
    // ============================================
    console.log('🔑 Seeding License Types...')
    const licenseTypes = [
        { key: 'module_laboratory', name: 'Laboratory Module', description: 'Lab test management and reporting', category: 'module', hasQuantity: false },
        { key: 'module_billing', name: 'Billing Module', description: 'Billing and invoicing', category: 'module', hasQuantity: false },
        { key: 'module_appointments', name: 'Appointments Module', description: 'Appointment scheduling', category: 'module', hasQuantity: false },
        { key: 'module_queue_management', name: 'Queue Management', description: 'Patient queue system', category: 'module', hasQuantity: false },
        { key: 'module_communication', name: 'Communication Module', description: 'WhatsApp, SMS, Email', category: 'module', hasQuantity: false },
        { key: 'module_inpatient', name: 'Inpatient Module', description: 'Inpatient admission and management', category: 'module', hasQuantity: false },
        { key: 'feature_whatsapp_bot', name: 'WhatsApp Bot', description: 'AI-powered WhatsApp chatbot', category: 'feature', hasQuantity: false },
        { key: 'feature_ai_analysis', name: 'AI Analysis', description: 'AI-powered test analysis', category: 'feature', hasQuantity: false },
    ]

    for (const licenseType of licenseTypes) {
        await prisma.licenseType.upsert({
            where: { key: licenseType.key },
            update: {},
            create: { ...licenseType, isActive: true },
        })
    }
    console.log(`✅ Created ${licenseTypes.length} license types\n`)

    // ============================================
    // 8. INTEGRATION TEMPLATES (29 COMPREHENSIVE)
    // ============================================
    console.log('🔌 Seeding Integration Templates...')

    const integrationTemplates = [
        // MESSAGING (6)
        {
            name: 'WhatsApp Business API',
            provider: 'meta',
            category: 'messaging',
            description: 'Send WhatsApp messages to patients using Meta Business API. Popular in India and globally.',
            isPopular: true,
            configSchema: {
                phoneNumberId: { type: 'string', label: 'Phone Number ID', required: true, helpText: 'Found in Meta Business Manager > WhatsApp > Phone Numbers', validation: '^\\d{15}$' },
                accessToken: { type: 'secret', label: 'Access Token', required: true, encrypted: true, helpText: 'Generate in Meta Business Manager > System Users' },
                businessAccountId: { type: 'string', label: 'Business Account ID', required: true, helpText: 'WhatsApp Business Account ID' },
                webhookVerifyToken: { type: 'secret', label: 'Webhook Verify Token', required: false, encrypted: true, helpText: 'Token for webhook verification (auto-generated if empty)' },
            },
            documentation: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
            createdBy: superAdmin.id
        },
        {
            name: 'Twilio SMS',
            provider: 'twilio',
            category: 'sms',
            description: 'Send SMS messages via Twilio. Popular in US and globally.',
            isPopular: true,
            configSchema: {
                accountSid: { type: 'string', label: 'Account SID', required: true, helpText: 'Found in Twilio Console > Account Info' },
                authToken: { type: 'secret', label: 'Auth Token', required: true, encrypted: true, helpText: 'Keep this secret! Found in Twilio Console' },
                fromNumber: { type: 'phone', label: 'From Phone Number', required: true, helpText: 'Format: +1234567890', validation: '^\\+[1-9]\\d{10,14}$' },
                messagingServiceSid: { type: 'string', label: 'Messaging Service SID', required: false, helpText: 'Optional: Use messaging service instead of from number' },
            },
            documentation: 'https://www.twilio.com/docs/sms',
            createdBy: superAdmin.id
        },
        {
            name: 'Gupshup SMS',
            provider: 'gupshup',
            category: 'sms',
            description: 'Send SMS messages via Gupshup. Popular SMS provider in India.',
            isPopular: true,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true, helpText: 'Found in Gupshup Dashboard > API Keys' },
                appName: { type: 'string', label: 'App Name', required: true, helpText: 'Your registered app name in Gupshup' },
                senderId: { type: 'string', label: 'Sender ID', required: true, helpText: '6-character alphanumeric sender ID (e.g., HEALTH)' },
            },
            documentation: 'https://docs.gupshup.io/docs/sms-api',
            createdBy: superAdmin.id
        },
        {
            name: 'Twilio Voice',
            provider: 'twilio',
            category: 'voice',
            description: 'Make voice calls and handle IVR via Twilio.',
            isPopular: false,
            configSchema: {
                accountSid: { type: 'string', label: 'Account SID', required: true },
                authToken: { type: 'secret', label: 'Auth Token', required: true, encrypted: true },
                fromNumber: { type: 'phone', label: 'From Phone Number', required: true, validation: '^\\+[1-9]\\d{10,14}$' },
                twimlAppSid: { type: 'string', label: 'TwiML App SID', required: false },
            },
            documentation: 'https://www.twilio.com/docs/voice',
            createdBy: superAdmin.id
        },
        {
            name: 'Exotel Voice',
            provider: 'exotel',
            category: 'voice',
            description: 'Make voice calls via Exotel. Popular voice provider in India.',
            isPopular: false,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true },
                apiToken: { type: 'secret', label: 'API Token', required: true, encrypted: true },
                accountSid: { type: 'string', label: 'Account SID', required: true },
                callerId: { type: 'phone', label: 'Caller ID', required: true, helpText: 'Your registered Exotel number' },
            },
            documentation: 'https://developer.exotel.com/api',
            createdBy: superAdmin.id
        },
        {
            name: 'Telegram Bot',
            provider: 'telegram',
            category: 'messaging',
            description: 'Send messages via Telegram Bot API.',
            isPopular: false,
            configSchema: {
                botToken: { type: 'secret', label: 'Bot Token', required: true, encrypted: true, helpText: 'Get from @BotFather on Telegram' },
                webhookUrl: { type: 'url', label: 'Webhook URL', required: false, helpText: 'Your server URL for receiving updates' },
            },
            documentation: 'https://core.telegram.org/bots/api',
            createdBy: superAdmin.id
        },

        // EMAIL (3)
        {
            name: 'Resend',
            provider: 'resend',
            category: 'email',
            description: 'Modern email API for developers. Simple and reliable.',
            isPopular: true,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true, helpText: 'Found in Resend Dashboard > API Keys' },
                fromEmail: { type: 'email', label: 'From Email', required: true, helpText: 'Must be verified in Resend (e.g., noreply@yourdomain.com)' },
                fromName: { type: 'string', label: 'From Name', required: true, helpText: 'Display name (e.g., HealthAI Clinic)' },
                replyToEmail: { type: 'email', label: 'Reply-To Email', required: false },
            },
            documentation: 'https://resend.com/docs',
            createdBy: superAdmin.id
        },
        {
            name: 'SendGrid',
            provider: 'sendgrid',
            category: 'email',
            description: 'Enterprise email delivery service. Popular in US.',
            isPopular: true,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true, helpText: 'Create in SendGrid > Settings > API Keys' },
                fromEmail: { type: 'email', label: 'From Email', required: true, helpText: 'Must be verified sender' },
                fromName: { type: 'string', label: 'From Name', required: true },
                replyToEmail: { type: 'email', label: 'Reply-To Email', required: false },
            },
            documentation: 'https://docs.sendgrid.com',
            createdBy: superAdmin.id
        },
        {
            name: 'AWS SES',
            provider: 'aws-ses',
            category: 'email',
            description: 'Amazon Simple Email Service. Cost-effective for high volume.',
            isPopular: false,
            configSchema: {
                accessKeyId: { type: 'secret', label: 'AWS Access Key ID', required: true, encrypted: true },
                secretAccessKey: { type: 'secret', label: 'AWS Secret Access Key', required: true, encrypted: true },
                region: { type: 'select', label: 'AWS Region', required: true, options: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'], default: 'us-east-1' },
                fromEmail: { type: 'email', label: 'From Email', required: true },
            },
            documentation: 'https://docs.aws.amazon.com/ses',
            createdBy: superAdmin.id
        },

        // VIDEO (3)
        {
            name: 'Daily.co',
            provider: 'daily',
            category: 'video',
            description: 'Video calling API for telehealth. Easy to integrate.',
            isPopular: true,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true, helpText: 'Found in Daily.co Dashboard > Developers' },
                domain: { type: 'string', label: 'Domain', required: true, helpText: 'Your Daily.co subdomain (e.g., yourcompany.daily.co)' },
                defaultRoomProperties: { type: 'json', label: 'Default Room Properties', required: false, helpText: 'JSON object with default room settings' },
            },
            documentation: 'https://docs.daily.co',
            createdBy: superAdmin.id
        },
        {
            name: 'Zoom',
            provider: 'zoom',
            category: 'video',
            description: 'Zoom video conferencing. Popular for telehealth in US.',
            isPopular: true,
            configSchema: {
                accountId: { type: 'string', label: 'Account ID', required: true, helpText: 'Found in Zoom Marketplace > Develop > Build App' },
                clientId: { type: 'string', label: 'Client ID', required: true },
                clientSecret: { type: 'secret', label: 'Client Secret', required: true, encrypted: true },
                defaultMeetingSettings: { type: 'json', label: 'Default Meeting Settings', required: false },
            },
            documentation: 'https://marketplace.zoom.us/docs/api-reference',
            createdBy: superAdmin.id
        },
        {
            name: 'Google Meet',
            provider: 'google-meet',
            category: 'video',
            description: 'Google Meet integration for video consultations.',
            isPopular: false,
            configSchema: {
                serviceAccountEmail: { type: 'email', label: 'Service Account Email', required: true, helpText: 'From Google Cloud Console' },
                privateKey: { type: 'secret', label: 'Private Key', required: true, encrypted: true, helpText: 'Service account private key (JSON)' },
                calendarId: { type: 'string', label: 'Calendar ID', required: true, helpText: 'Google Calendar ID for scheduling' },
            },
            documentation: 'https://developers.google.com/meet',
            createdBy: superAdmin.id
        },

        // LLM (4)
        {
            name: 'OpenAI GPT',
            provider: 'openai',
            category: 'llm',
            description: 'ChatGPT and GPT-4 for AI-powered features.',
            isPopular: true,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true, helpText: 'From OpenAI Platform > API Keys' },
                model: { type: 'select', label: 'Model', required: true, options: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'], default: 'gpt-4-turbo', helpText: 'Choose the model to use' },
                organizationId: { type: 'string', label: 'Organization ID', required: false },
                maxTokens: { type: 'number', label: 'Max Tokens', required: false, default: 1000 },
            },
            documentation: 'https://platform.openai.com/docs',
            createdBy: superAdmin.id
        },
        {
            name: 'Google Gemini',
            provider: 'gemini',
            category: 'llm',
            description: 'Google Gemini AI for intelligent features.',
            isPopular: true,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true, helpText: 'From Google AI Studio' },
                model: { type: 'select', label: 'Model', required: true, options: ['gemini-pro', 'gemini-pro-vision', 'gemini-ultra'], default: 'gemini-pro' },
            },
            documentation: 'https://ai.google.dev/docs',
            createdBy: superAdmin.id
        },
        {
            name: 'Anthropic Claude',
            provider: 'anthropic',
            category: 'llm',
            description: 'Claude AI for advanced conversational features.',
            isPopular: false,
            configSchema: {
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true },
                model: { type: 'select', label: 'Model', required: true, options: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'], default: 'claude-3-sonnet' },
                maxTokens: { type: 'number', label: 'Max Tokens', required: false, default: 1000 },
            },
            documentation: 'https://docs.anthropic.com',
            createdBy: superAdmin.id
        },
        {
            name: 'Azure OpenAI',
            provider: 'azure-openai',
            category: 'llm',
            description: 'OpenAI models via Azure for enterprise compliance.',
            isPopular: false,
            configSchema: {
                endpoint: { type: 'url', label: 'Azure Endpoint', required: true, helpText: 'Your Azure OpenAI resource endpoint' },
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true },
                deploymentName: { type: 'string', label: 'Deployment Name', required: true, helpText: 'Your model deployment name' },
                apiVersion: { type: 'string', label: 'API Version', required: true, default: '2024-02-01' },
            },
            documentation: 'https://learn.microsoft.com/azure/ai-services/openai',
            createdBy: superAdmin.id
        },

        // PAYMENT (3)
        {
            name: 'Stripe',
            provider: 'stripe',
            category: 'payment',
            description: 'Payment processing for US and global markets.',
            isPopular: true,
            configSchema: {
                publishableKey: { type: 'string', label: 'Publishable Key', required: true, helpText: 'Starts with pk_' },
                secretKey: { type: 'secret', label: 'Secret Key', required: true, encrypted: true, helpText: 'Starts with sk_ - Keep this secret!' },
                webhookSecret: { type: 'secret', label: 'Webhook Secret', required: false, encrypted: true, helpText: 'For webhook signature verification' },
                currency: { type: 'select', label: 'Default Currency', required: true, options: ['usd', 'inr', 'eur', 'gbp'], default: 'usd' },
            },
            documentation: 'https://stripe.com/docs/api',
            createdBy: superAdmin.id
        },
        {
            name: 'Razorpay',
            provider: 'razorpay',
            category: 'payment',
            description: 'Payment gateway for India. Supports UPI, cards, wallets.',
            isPopular: true,
            configSchema: {
                keyId: { type: 'string', label: 'Key ID', required: true, helpText: 'Found in Razorpay Dashboard > Settings > API Keys' },
                keySecret: { type: 'secret', label: 'Key Secret', required: true, encrypted: true },
                webhookSecret: { type: 'secret', label: 'Webhook Secret', required: false, encrypted: true },
                currency: { type: 'string', label: 'Currency', required: true, default: 'INR' },
            },
            documentation: 'https://razorpay.com/docs/api',
            createdBy: superAdmin.id
        },
        {
            name: 'PayPal',
            provider: 'paypal',
            category: 'payment',
            description: 'PayPal payment processing.',
            isPopular: false,
            configSchema: {
                clientId: { type: 'string', label: 'Client ID', required: true },
                clientSecret: { type: 'secret', label: 'Client Secret', required: true, encrypted: true },
                mode: { type: 'select', label: 'Mode', required: true, options: ['sandbox', 'live'], default: 'sandbox' },
            },
            documentation: 'https://developer.paypal.com/docs/api',
            createdBy: superAdmin.id
        },

        // INSURANCE (2)
        {
            name: 'Availity',
            provider: 'availity',
            category: 'insurance',
            description: 'Insurance eligibility and claims for US healthcare.',
            isPopular: false,
            configSchema: {
                clientId: { type: 'string', label: 'Client ID', required: true },
                clientSecret: { type: 'secret', label: 'Client Secret', required: true, encrypted: true },
                scope: { type: 'string', label: 'Scope', required: true, default: 'eligibility claims' },
                environment: { type: 'select', label: 'Environment', required: true, options: ['sandbox', 'production'], default: 'sandbox' },
            },
            documentation: 'https://developer.availity.com',
            createdBy: superAdmin.id
        },
        {
            name: 'NPCI',
            provider: 'npci',
            category: 'insurance',
            description: 'National Payments Corporation of India for insurance claims.',
            isPopular: false,
            configSchema: {
                memberId: { type: 'string', label: 'Member ID', required: true, helpText: 'Your NPCI member ID' },
                apiKey: { type: 'secret', label: 'API Key', required: true, encrypted: true },
                certificatePath: { type: 'string', label: 'Certificate Path', required: true, helpText: 'Path to your NPCI certificate' },
                environment: { type: 'select', label: 'Environment', required: true, options: ['uat', 'production'], default: 'uat' },
            },
            documentation: 'https://www.npci.org.in',
            createdBy: superAdmin.id
        },

        // STORAGE (2)
        {
            name: 'AWS S3',
            provider: 'aws-s3',
            category: 'storage',
            description: 'Amazon S3 for storing medical records and documents.',
            isPopular: true,
            configSchema: {
                accessKeyId: { type: 'secret', label: 'Access Key ID', required: true, encrypted: true },
                secretAccessKey: { type: 'secret', label: 'Secret Access Key', required: true, encrypted: true },
                region: { type: 'select', label: 'Region', required: true, options: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'], default: 'us-east-1' },
                bucketName: { type: 'string', label: 'Bucket Name', required: true },
            },
            documentation: 'https://docs.aws.amazon.com/s3',
            createdBy: superAdmin.id
        },
        {
            name: 'Google Cloud Storage',
            provider: 'gcp-storage',
            category: 'storage',
            description: 'Google Cloud Storage for document management.',
            isPopular: false,
            configSchema: {
                projectId: { type: 'string', label: 'Project ID', required: true },
                serviceAccountKey: { type: 'secret', label: 'Service Account Key', required: true, encrypted: true, helpText: 'JSON key file content' },
                bucketName: { type: 'string', label: 'Bucket Name', required: true },
            },
            documentation: 'https://cloud.google.com/storage/docs',
            createdBy: superAdmin.id
        },

        // ANALYTICS (2)
        {
            name: 'Google Analytics 4',
            provider: 'google-analytics',
            category: 'analytics',
            description: 'Track patient portal usage and engagement.',
            isPopular: true,
            configSchema: {
                measurementId: { type: 'string', label: 'Measurement ID', required: true, helpText: 'Starts with G- (e.g., G-XXXXXXXXXX)' },
                apiSecret: { type: 'secret', label: 'API Secret', required: true, encrypted: true, helpText: 'For Measurement Protocol' },
            },
            documentation: 'https://developers.google.com/analytics/devguides/collection/ga4',
            createdBy: superAdmin.id
        },
        {
            name: 'Mixpanel',
            provider: 'mixpanel',
            category: 'analytics',
            description: 'Product analytics for healthcare applications.',
            isPopular: false,
            configSchema: {
                projectToken: { type: 'string', label: 'Project Token', required: true },
                apiSecret: { type: 'secret', label: 'API Secret', required: true, encrypted: true },
            },
            documentation: 'https://developer.mixpanel.com/docs',
            createdBy: superAdmin.id
        },
    ]

    let createdTemplates = 0
    for (const template of integrationTemplates) {
        await prisma.integrationTemplate.upsert({
            where: {
                provider_name: {
                    provider: template.provider,
                    name: template.name
                }
            },
            update: {},
            create: template
        })
        createdTemplates++
    }
    console.log(`✅ Created ${createdTemplates} integration templates\n`)

    // ============================================
    // 9. WHATSAPP TEMPLATES
    // ============================================
    console.log('💬 Seeding WhatsApp Templates...')

    const whatsappTemplates = [
        {
            name: "Appointment Reminder",
            category: "appointment_reminder",
            language: "en",
            defaultHeader: "Appointment Reminder",
            defaultBody: "*Hello {{patient_name}}*,\n\nThis is a reminder for your appointment on *{{appointment_date}}* at *{{appointment_time}}* with Dr. {{doctor_name}}.\n\nPlease arrive 15 minutes early.",
            defaultFooter: "HealthAI Diagnostic Center",
            buttonType: "quick_reply",
            buttons: [
                { id: "1", type: "quick_reply", text: "✅ Confirm" },
                { id: "2", type: "quick_reply", text: "📅 Reschedule" },
                { id: "3", type: "quick_reply", text: "❌ Cancel" }
            ],
            // Kept for backward compatibility if needed, but new system uses 'buttons' field
            defaultButtons: [
                { type: 'quick_reply', text: 'Confirm' },
                { type: 'quick_reply', text: 'Reschedule' },
                { type: 'quick_reply', text: 'Cancel' }
            ],
            useRichFormatting: true,
            variables: ["patient_name", "appointment_date", "appointment_time", "doctor_name"],
            description: "Send appointment reminders with quick reply buttons",
            isRecommended: true
        },
        {
            name: "Lab Results Ready",
            category: "result_ready",
            language: "en",
            defaultHeader: "Test Results Ready",
            defaultBody: "*Hello {{patient_name}}*,\n\nYour *{{test_name}}* results are now available.\n\nPlease visit our portal to view your report.",
            defaultFooter: "HealthAI Diagnostic Center",
            buttonType: "call_to_action",
            buttons: [
                { id: "1", type: "url", text: "🌐 View Report", url: "{{portal_url}}" },
                { id: "2", type: "phone_number", text: "📞 Call Us", phone_number: "{{clinic_phone}}" }
            ],
            defaultButtons: [
                { type: 'url', text: 'View Results', url: '{{portal_url}}' }
            ],
            useRichFormatting: true,
            variables: ["patient_name", "test_name", "portal_url", "clinic_phone"],
            description: "Notify patients when lab results are ready with direct link",
            isRecommended: true
        },
        {
            name: "Welcome Message",
            category: "welcome",
            language: "en",
            defaultHeader: "Welcome to {{clinic_name}}",
            defaultBody: "Hello {{patient_name}},\n\nWelcome to *{{clinic_name}}*! We are committed to providing you with the best healthcare services.\n\nYour patient ID is `{{patient_id}}`.",
            defaultFooter: "Save this number",
            buttonType: "none",
            buttons: [],
            defaultButtons: null,
            useRichFormatting: true,
            variables: ["clinic_name", "patient_name", "patient_id"],
            description: "Welcome new patients",
            isRecommended: true
        },
        {
            name: "Payment Reminder",
            category: "payment_reminder",
            language: "en",
            defaultHeader: "Payment Due",
            defaultBody: "Hello {{patient_name}},\n\nYou have a pending payment of *{{amount}}* for {{service_name}}.\n\nPlease pay by the due date to avoid late fees.",
            defaultFooter: "Secure Payment",
            buttonType: "call_to_action",
            buttons: [
                { id: "1", type: "url", text: "💳 Pay Now", url: "{{payment_link}}" }
            ],
            defaultButtons: [
                { type: 'url', text: 'Pay Now', url: '{{payment_link}}' }
            ],
            useRichFormatting: true,
            variables: ["patient_name", "amount", "service_name", "payment_link"],
            description: "Send payment reminders with payment link",
            isRecommended: false
        },
        {
            name: 'Prescription Ready',
            category: 'prescription_ready',
            language: 'en',
            defaultHeader: 'Prescription Ready',
            defaultBody: 'Hello {{patient_name}}, your prescription from Dr. {{doctor_name}} is ready for pickup. Please collect it from our pharmacy during working hours.',
            defaultFooter: 'Working hours: {{working_hours}}',
            buttonType: "none",
            buttons: [],
            defaultButtons: null,
            useRichFormatting: true,
            variables: ['patient_name', 'doctor_name', 'working_hours'],
            description: 'Notify when prescription is ready',
            isRecommended: false
        },
        {
            name: 'Follow-up Reminder',
            category: 'follow_up',
            language: 'en',
            defaultHeader: 'Follow-up Reminder',
            defaultBody: 'Hello {{patient_name}}, Dr. {{doctor_name}} recommends a follow-up visit. Please schedule your appointment at your earliest convenience.',
            defaultFooter: 'Book online: {{booking_link}} or call {{clinic_phone}}',
            buttonType: "call_to_action",
            buttons: [
                { id: "1", type: "url", text: "Book Appointment", url: "{{booking_link}}" }
            ],
            defaultButtons: [
                { type: 'url', text: 'Book Appointment', url: '{{booking_link}}' }
            ],
            useRichFormatting: true,
            variables: ['patient_name', 'doctor_name', 'booking_link', 'clinic_phone'],
            description: 'Send follow-up reminders',
            isRecommended: true
        }
    ]

    let createdWhatsAppTemplates = 0
    for (const template of whatsappTemplates) {
        const metadata = {
            header: template.defaultHeader,
            footer: template.defaultFooter,
            buttons: template.buttons,
            buttonType: template.buttonType,
            useRichFormatting: template.useRichFormatting
        }

        const data = {
            name: template.name,
            type: 'WHATSAPP',
            category: template.category,
            language: template.language,
            content: template.defaultBody,
            metadata: metadata,
            variables: template.variables,
            description: template.description,
            isRecommended: template.isRecommended,
            isSystem: true,
            isShared: true
        }

        const existing = await prisma.communicationTemplate.findFirst({
            where: {
                name: template.name,
                type: 'WHATSAPP'
            }
        })

        if (!existing) {
            await prisma.communicationTemplate.create({
                data: data
            })
            createdWhatsAppTemplates++
        }
    }
    console.log(`✅ Created ${createdWhatsAppTemplates} Communication Templates (WhatsApp)\n`)

    // ============================================
    // SUMMARY
    // ============================================
    console.log('✨ MASTER Seed Complete!\n')
    console.log('📋 Summary:')
    console.log(`   ✅ Organization Types: ${orgTypes.length}`)
    console.log(`   ✅ Timezones: ${timezones.length}`)
    console.log(`   ✅ Countries: ${countries.length}`)
    console.log(`   ✅ States: ${totalStates}`)
    console.log(`   ✅ Subscription Plans: ${plans.length}`)
    console.log(`   ✅ Super Admin Accounts: 2`)
    console.log(`   ✅ Specialties: ${specialties.length}`)
    console.log(`   ✅ License Types: ${licenseTypes.length}`)
    console.log(`   ✅ Integration Templates: ${createdTemplates}`)
    console.log(`   ✅ WhatsApp Templates: ${createdWhatsAppTemplates}`)
    console.log('\n🔐 Login Credentials:')
    console.log('   Email: superadmin@healthai.com')
    console.log('   Password: Admin@123')
    console.log('\n🎉 Your HealthAI Platform is ready to use!')
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
