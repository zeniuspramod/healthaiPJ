import { ManagementClient } from '@healthai/database'

const prisma = new ManagementClient()

const templates = [
    // ============================================
    // MESSAGING INTEGRATIONS (6)
    // ============================================
    {
        name: 'WhatsApp Business API',
        provider: 'meta',
        category: 'messaging',
        description: 'Send WhatsApp messages to patients using Meta Business API. Popular in India and globally.',
        isPopular: true,
        configSchema: {
            phoneNumberId: {
                type: 'string',
                label: 'Phone Number ID',
                required: true,
                helpText: 'Found in Meta Business Manager > WhatsApp > Phone Numbers',
                validation: '^\\d{15}$',
            },
            accessToken: {
                type: 'secret',
                label: 'Access Token',
                required: true,
                encrypted: true,
                helpText: 'Generate in Meta Business Manager > System Users',
            },
            businessAccountId: {
                type: 'string',
                label: 'Business Account ID',
                required: true,
                helpText: 'WhatsApp Business Account ID',
            },
            webhookVerifyToken: {
                type: 'secret',
                label: 'Webhook Verify Token',
                required: false,
                encrypted: true,
                helpText: 'Token for webhook verification (auto-generated if empty)',
            },
        },
        documentation: 'https://developers.facebook.com/docs/whatsapp/cloud-api',
    },
    {
        name: 'Twilio SMS',
        provider: 'twilio',
        category: 'sms',
        description: 'Send SMS messages via Twilio. Popular in US and globally.',
        isPopular: true,
        configSchema: {
            accountSid: {
                type: 'string',
                label: 'Account SID',
                required: true,
                helpText: 'Found in Twilio Console > Account Info',
            },
            authToken: {
                type: 'secret',
                label: 'Auth Token',
                required: true,
                encrypted: true,
                helpText: 'Keep this secret! Found in Twilio Console',
            },
            fromNumber: {
                type: 'phone',
                label: 'From Phone Number',
                required: true,
                helpText: 'Format: +1234567890',
                validation: '^\\+[1-9]\\d{10,14}$',
            },
            messagingServiceSid: {
                type: 'string',
                label: 'Messaging Service SID',
                required: false,
                helpText: 'Optional: Use messaging service instead of from number',
            },
        },
        documentation: 'https://www.twilio.com/docs/sms',
    },
    {
        name: 'Gupshup SMS',
        provider: 'gupshup',
        category: 'sms',
        description: 'Send SMS messages via Gupshup. Popular SMS provider in India.',
        isPopular: true,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
                helpText: 'Found in Gupshup Dashboard > API Keys',
            },
            appName: {
                type: 'string',
                label: 'App Name',
                required: true,
                helpText: 'Your registered app name in Gupshup',
            },
            senderId: {
                type: 'string',
                label: 'Sender ID',
                required: true,
                helpText: '6-character alphanumeric sender ID (e.g., HEALTH)',
            },
        },
        documentation: 'https://docs.gupshup.io/docs/sms-api',
    },
    {
        name: 'Twilio Voice',
        provider: 'twilio',
        category: 'voice',
        description: 'Make voice calls and handle IVR via Twilio.',
        isPopular: false,
        configSchema: {
            accountSid: {
                type: 'string',
                label: 'Account SID',
                required: true,
            },
            authToken: {
                type: 'secret',
                label: 'Auth Token',
                required: true,
                encrypted: true,
            },
            fromNumber: {
                type: 'phone',
                label: 'From Phone Number',
                required: true,
                validation: '^\\+[1-9]\\d{10,14}$',
            },
            twimlAppSid: {
                type: 'string',
                label: 'TwiML App SID',
                required: false,
            },
        },
        documentation: 'https://www.twilio.com/docs/voice',
    },
    {
        name: 'Exotel Voice',
        provider: 'exotel',
        category: 'voice',
        description: 'Make voice calls via Exotel. Popular voice provider in India.',
        isPopular: false,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
            },
            apiToken: {
                type: 'secret',
                label: 'API Token',
                required: true,
                encrypted: true,
            },
            accountSid: {
                type: 'string',
                label: 'Account SID',
                required: true,
            },
            callerId: {
                type: 'phone',
                label: 'Caller ID',
                required: true,
                helpText: 'Your registered Exotel number',
            },
        },
        documentation: 'https://developer.exotel.com/api',
    },
    {
        name: 'Telegram Bot',
        provider: 'telegram',
        category: 'messaging',
        description: 'Send messages via Telegram Bot API.',
        isPopular: false,
        configSchema: {
            botToken: {
                type: 'secret',
                label: 'Bot Token',
                required: true,
                encrypted: true,
                helpText: 'Get from @BotFather on Telegram',
            },
            webhookUrl: {
                type: 'url',
                label: 'Webhook URL',
                required: false,
                helpText: 'Your server URL for receiving updates',
            },
        },
        documentation: 'https://core.telegram.org/bots/api',
    },

    // ============================================
    // EMAIL INTEGRATIONS (3)
    // ============================================
    {
        name: 'Resend',
        provider: 'resend',
        category: 'email',
        description: 'Modern email API for developers. Simple and reliable.',
        isPopular: true,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
                helpText: 'Found in Resend Dashboard > API Keys',
            },
            fromEmail: {
                type: 'email',
                label: 'From Email',
                required: true,
                helpText: 'Must be verified in Resend (e.g., noreply@yourdomain.com)',
            },
            fromName: {
                type: 'string',
                label: 'From Name',
                required: true,
                helpText: 'Display name (e.g., HealthAI Clinic)',
            },
            replyToEmail: {
                type: 'email',
                label: 'Reply-To Email',
                required: false,
            },
        },
        documentation: 'https://resend.com/docs',
    },
    {
        name: 'SendGrid',
        provider: 'sendgrid',
        category: 'email',
        description: 'Enterprise email delivery service. Popular in US.',
        isPopular: true,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
                helpText: 'Create in SendGrid > Settings > API Keys',
            },
            fromEmail: {
                type: 'email',
                label: 'From Email',
                required: true,
                helpText: 'Must be verified sender',
            },
            fromName: {
                type: 'string',
                label: 'From Name',
                required: true,
            },
            replyToEmail: {
                type: 'email',
                label: 'Reply-To Email',
                required: false,
            },
        },
        documentation: 'https://docs.sendgrid.com',
    },
    {
        name: 'AWS SES',
        provider: 'aws-ses',
        category: 'email',
        description: 'Amazon Simple Email Service. Cost-effective for high volume.',
        isPopular: false,
        configSchema: {
            accessKeyId: {
                type: 'secret',
                label: 'AWS Access Key ID',
                required: true,
                encrypted: true,
            },
            secretAccessKey: {
                type: 'secret',
                label: 'AWS Secret Access Key',
                required: true,
                encrypted: true,
            },
            region: {
                type: 'select',
                label: 'AWS Region',
                required: true,
                options: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'],
                default: 'us-east-1',
            },
            fromEmail: {
                type: 'email',
                label: 'From Email',
                required: true,
            },
        },
        documentation: 'https://docs.aws.amazon.com/ses',
    },

    // ============================================
    // VIDEO INTEGRATIONS (3)
    // ============================================
    {
        name: 'Daily.co',
        provider: 'daily',
        category: 'video',
        description: 'Video calling API for telehealth. Easy to integrate.',
        isPopular: true,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
                helpText: 'Found in Daily.co Dashboard > Developers',
            },
            domain: {
                type: 'string',
                label: 'Domain',
                required: true,
                helpText: 'Your Daily.co subdomain (e.g., yourcompany.daily.co)',
            },
            defaultRoomProperties: {
                type: 'json',
                label: 'Default Room Properties',
                required: false,
                helpText: 'JSON object with default room settings',
            },
        },
        documentation: 'https://docs.daily.co',
    },
    {
        name: 'Zoom',
        provider: 'zoom',
        category: 'video',
        description: 'Zoom video conferencing. Popular for telehealth in US.',
        isPopular: true,
        configSchema: {
            accountId: {
                type: 'string',
                label: 'Account ID',
                required: true,
                helpText: 'Found in Zoom Marketplace > Develop > Build App',
            },
            clientId: {
                type: 'string',
                label: 'Client ID',
                required: true,
            },
            clientSecret: {
                type: 'secret',
                label: 'Client Secret',
                required: true,
                encrypted: true,
            },
            defaultMeetingSettings: {
                type: 'json',
                label: 'Default Meeting Settings',
                required: false,
            },
        },
        documentation: 'https://marketplace.zoom.us/docs/api-reference',
    },
    {
        name: 'Google Meet',
        provider: 'google-meet',
        category: 'video',
        description: 'Google Meet integration for video consultations.',
        isPopular: false,
        configSchema: {
            serviceAccountEmail: {
                type: 'email',
                label: 'Service Account Email',
                required: true,
                helpText: 'From Google Cloud Console',
            },
            privateKey: {
                type: 'secret',
                label: 'Private Key',
                required: true,
                encrypted: true,
                helpText: 'Service account private key (JSON)',
            },
            calendarId: {
                type: 'string',
                label: 'Calendar ID',
                required: true,
                helpText: 'Google Calendar ID for scheduling',
            },
        },
        documentation: 'https://developers.google.com/meet',
    },

    // ============================================
    // LLM INTEGRATIONS (4)
    // ============================================
    {
        name: 'OpenAI GPT',
        provider: 'openai',
        category: 'llm',
        description: 'ChatGPT and GPT-4 for AI-powered features.',
        isPopular: true,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
                helpText: 'From OpenAI Platform > API Keys',
            },
            model: {
                type: 'select',
                label: 'Model',
                required: true,
                options: ['gpt-4', 'gpt-4-turbo', 'gpt-3.5-turbo'],
                default: 'gpt-4-turbo',
                helpText: 'Choose the model to use',
            },
            organizationId: {
                type: 'string',
                label: 'Organization ID',
                required: false,
            },
            maxTokens: {
                type: 'number',
                label: 'Max Tokens',
                required: false,
                default: 1000,
            },
        },
        documentation: 'https://platform.openai.com/docs',
    },
    {
        name: 'Google Gemini',
        provider: 'gemini',
        category: 'llm',
        description: 'Google Gemini AI for intelligent features.',
        isPopular: true,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
                helpText: 'From Google AI Studio',
            },
            model: {
                type: 'select',
                label: 'Model',
                required: true,
                options: ['gemini-pro', 'gemini-pro-vision', 'gemini-ultra'],
                default: 'gemini-pro',
            },
        },
        documentation: 'https://ai.google.dev/docs',
    },
    {
        name: 'Anthropic Claude',
        provider: 'anthropic',
        category: 'llm',
        description: 'Claude AI for advanced conversational features.',
        isPopular: false,
        configSchema: {
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
            },
            model: {
                type: 'select',
                label: 'Model',
                required: true,
                options: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
                default: 'claude-3-sonnet',
            },
            maxTokens: {
                type: 'number',
                label: 'Max Tokens',
                required: false,
                default: 1000,
            },
        },
        documentation: 'https://docs.anthropic.com',
    },
    {
        name: 'Azure OpenAI',
        provider: 'azure-openai',
        category: 'llm',
        description: 'OpenAI models via Azure for enterprise compliance.',
        isPopular: false,
        configSchema: {
            endpoint: {
                type: 'url',
                label: 'Azure Endpoint',
                required: true,
                helpText: 'Your Azure OpenAI resource endpoint',
            },
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
            },
            deploymentName: {
                type: 'string',
                label: 'Deployment Name',
                required: true,
                helpText: 'Your model deployment name',
            },
            apiVersion: {
                type: 'string',
                label: 'API Version',
                required: true,
                default: '2024-02-01',
            },
        },
        documentation: 'https://learn.microsoft.com/azure/ai-services/openai',
    },

    // ============================================
    // PAYMENT INTEGRATIONS (3)
    // ============================================
    {
        name: 'Stripe',
        provider: 'stripe',
        category: 'payment',
        description: 'Payment processing for US and global markets.',
        isPopular: true,
        configSchema: {
            publishableKey: {
                type: 'string',
                label: 'Publishable Key',
                required: true,
                helpText: 'Starts with pk_',
            },
            secretKey: {
                type: 'secret',
                label: 'Secret Key',
                required: true,
                encrypted: true,
                helpText: 'Starts with sk_ - Keep this secret!',
            },
            webhookSecret: {
                type: 'secret',
                label: 'Webhook Secret',
                required: false,
                encrypted: true,
                helpText: 'For webhook signature verification',
            },
            currency: {
                type: 'select',
                label: 'Default Currency',
                required: true,
                options: ['usd', 'inr', 'eur', 'gbp'],
                default: 'usd',
            },
        },
        documentation: 'https://stripe.com/docs/api',
    },
    {
        name: 'Razorpay',
        provider: 'razorpay',
        category: 'payment',
        description: 'Payment gateway for India. Supports UPI, cards, wallets.',
        isPopular: true,
        configSchema: {
            keyId: {
                type: 'string',
                label: 'Key ID',
                required: true,
                helpText: 'Found in Razorpay Dashboard > Settings > API Keys',
            },
            keySecret: {
                type: 'secret',
                label: 'Key Secret',
                required: true,
                encrypted: true,
            },
            webhookSecret: {
                type: 'secret',
                label: 'Webhook Secret',
                required: false,
                encrypted: true,
            },
            currency: {
                type: 'string',
                label: 'Currency',
                required: true,
                default: 'INR',
            },
        },
        documentation: 'https://razorpay.com/docs/api',
    },
    {
        name: 'PayPal',
        provider: 'paypal',
        category: 'payment',
        description: 'PayPal payment processing.',
        isPopular: false,
        configSchema: {
            clientId: {
                type: 'string',
                label: 'Client ID',
                required: true,
            },
            clientSecret: {
                type: 'secret',
                label: 'Client Secret',
                required: true,
                encrypted: true,
            },
            mode: {
                type: 'select',
                label: 'Mode',
                required: true,
                options: ['sandbox', 'live'],
                default: 'sandbox',
            },
        },
        documentation: 'https://developer.paypal.com/docs/api',
    },

    // ============================================
    // INSURANCE/CLAIMS INTEGRATIONS (2)
    // ============================================
    {
        name: 'Availity',
        provider: 'availity',
        category: 'insurance',
        description: 'Insurance eligibility and claims for US healthcare.',
        isPopular: false,
        configSchema: {
            clientId: {
                type: 'string',
                label: 'Client ID',
                required: true,
            },
            clientSecret: {
                type: 'secret',
                label: 'Client Secret',
                required: true,
                encrypted: true,
            },
            scope: {
                type: 'string',
                label: 'Scope',
                required: true,
                default: 'eligibility claims',
            },
            environment: {
                type: 'select',
                label: 'Environment',
                required: true,
                options: ['sandbox', 'production'],
                default: 'sandbox',
            },
        },
        documentation: 'https://developer.availity.com',
    },
    {
        name: 'NPCI',
        provider: 'npci',
        category: 'insurance',
        description: 'National Payments Corporation of India for insurance claims.',
        isPopular: false,
        configSchema: {
            memberId: {
                type: 'string',
                label: 'Member ID',
                required: true,
                helpText: 'Your NPCI member ID',
            },
            apiKey: {
                type: 'secret',
                label: 'API Key',
                required: true,
                encrypted: true,
            },
            certificatePath: {
                type: 'string',
                label: 'Certificate Path',
                required: true,
                helpText: 'Path to your NPCI certificate',
            },
            environment: {
                type: 'select',
                label: 'Environment',
                required: true,
                options: ['uat', 'production'],
                default: 'uat',
            },
        },
        documentation: 'https://www.npci.org.in',
    },

    // ============================================
    // STORAGE INTEGRATIONS (2)
    // ============================================
    {
        name: 'AWS S3',
        provider: 'aws-s3',
        category: 'storage',
        description: 'Amazon S3 for storing medical records and documents.',
        isPopular: true,
        configSchema: {
            accessKeyId: {
                type: 'secret',
                label: 'Access Key ID',
                required: true,
                encrypted: true,
            },
            secretAccessKey: {
                type: 'secret',
                label: 'Secret Access Key',
                required: true,
                encrypted: true,
            },
            region: {
                type: 'select',
                label: 'Region',
                required: true,
                options: ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-south-1'],
                default: 'us-east-1',
            },
            bucketName: {
                type: 'string',
                label: 'Bucket Name',
                required: true,
            },
        },
        documentation: 'https://docs.aws.amazon.com/s3',
    },
    {
        name: 'Google Cloud Storage',
        provider: 'gcp-storage',
        category: 'storage',
        description: 'Google Cloud Storage for document management.',
        isPopular: false,
        configSchema: {
            projectId: {
                type: 'string',
                label: 'Project ID',
                required: true,
            },
            serviceAccountKey: {
                type: 'secret',
                label: 'Service Account Key',
                required: true,
                encrypted: true,
                helpText: 'JSON key file content',
            },
            bucketName: {
                type: 'string',
                label: 'Bucket Name',
                required: true,
            },
        },
        documentation: 'https://cloud.google.com/storage/docs',
    },

    // ============================================
    // ANALYTICS INTEGRATIONS (2)
    // ============================================
    {
        name: 'Google Analytics 4',
        provider: 'google-analytics',
        category: 'analytics',
        description: 'Track patient portal usage and engagement.',
        isPopular: true,
        configSchema: {
            measurementId: {
                type: 'string',
                label: 'Measurement ID',
                required: true,
                helpText: 'Starts with G- (e.g., G-XXXXXXXXXX)',
            },
            apiSecret: {
                type: 'secret',
                label: 'API Secret',
                required: true,
                encrypted: true,
                helpText: 'For Measurement Protocol',
            },
        },
        documentation: 'https://developers.google.com/analytics/devguides/collection/ga4',
    },
    {
        name: 'Mixpanel',
        provider: 'mixpanel',
        category: 'analytics',
        description: 'Product analytics for healthcare applications.',
        isPopular: false,
        configSchema: {
            projectToken: {
                type: 'string',
                label: 'Project Token',
                required: true,
            },
            apiSecret: {
                type: 'secret',
                label: 'API Secret',
                required: true,
                encrypted: true,
            },
        },
        documentation: 'https://developer.mixpanel.com/docs',
    },
]

async function main() {
    console.log('🌱 Starting integration templates seed...')

    // Get the first super admin to use as createdBy
    const superAdmin = await prisma.superAdmin.findFirst()

    if (!superAdmin) {
        throw new Error('No super admin found. Please create a super admin first.')
    }

    console.log(`Using super admin: ${superAdmin.email}`)

    let created = 0
    let skipped = 0

    for (const template of templates) {
        try {
            // Check if template already exists
            const existing = await prisma.integrationTemplate.findUnique({
                where: {
                    provider_name: {
                        provider: template.provider,
                        name: template.name,
                    },
                },
            })

            if (existing) {
                console.log(`⏭️  Skipping ${template.name} (already exists)`)
                skipped++
                continue
            }

            // Create template
            await prisma.integrationTemplate.create({
                data: {
                    ...template,
                    createdBy: superAdmin.id,
                },
            })

            console.log(`✅ Created ${template.name}`)
            created++
        } catch (error) {
            console.error(`❌ Error creating ${template.name}:`, error)
        }
    }

    console.log('\n📊 Summary:')
    console.log(`   Created: ${created}`)
    console.log(`   Skipped: ${skipped}`)
    console.log(`   Total: ${templates.length}`)
    console.log('\n✨ Seed completed!')
}

main()
    .catch((e) => {
        console.error('❌ Seed failed:', e)
        process.exit(1)
    })
    .finally(async () => {
        await prisma.$disconnect()
    })
