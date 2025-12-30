import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"
import { decryptConfig, IntegrationConfigurationService } from "@healthai/services"
import {
    createOpenAIProvider,
    createTwilioProvider,
    createSendGridProvider,
    createAnthropicProvider,
    createGeminiProvider,
    createWhatsAppProvider,
    createTelegramProvider,
    createDailyProvider,
    createResendProvider,
    createGupshupProvider,
    createRazorpayProvider,
    createStripeProvider,
    createAWSSESProvider,
    createZoomProvider,
    createExotelProvider,
    createAzureOpenAIProvider,
    createAWSS3Provider,
    createGoogleAnalyticsProvider,
    createGoogleMeetProvider,
    createPayPalProvider,
    createGCPStorageProvider,
    createMixpanelProvider,
    createAvailityProvider,
    createNPCIProvider,
} from "@healthai/integrations"

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        // Await params for Next.js 15+
        const params = await context.params

        const session = await auth()
        if (!session?.user) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
        }

        if (!["admin", "super_admin"].includes(session.user.role)) {
            return NextResponse.json({ error: "Forbidden" }, { status: 403 })
        }

        const integration = await prisma.integration.findUnique({
            where: {
                id: params.id,
                tenantId: session.user.tenantId,
            },
        })

        if (!integration) {
            return NextResponse.json({ error: "Integration not found" }, { status: 404 })
        }

        // Decrypt config
        const config = decryptConfig(integration.config as string)

        // Test connection based on provider
        let result

        switch (integration.provider) {
            case "openai":
                const openai = createOpenAIProvider(config as any)
                result = await openai.testConnection()
                break

            case "anthropic":
                const anthropic = createAnthropicProvider(config as any)
                result = await anthropic.testConnection()
                break

            case "gemini":
                const gemini = createGeminiProvider(config as any)
                result = await gemini.testConnection()
                break

            case "twilio":
                const twilio = createTwilioProvider(config as any)
                result = await twilio.testConnection()
                break

            case "meta":
            case "whatsapp":
                const whatsapp = createWhatsAppProvider(config as any)
                result = await whatsapp.testConnection()
                break

            case "telegram":
                const telegram = createTelegramProvider(config as any)
                result = await telegram.testConnection()
                break

            case "daily":
                const daily = createDailyProvider(config as any)
                result = await daily.testConnection()
                break

            case "sendgrid":
                const sendgrid = createSendGridProvider(config as any)
                result = await sendgrid.testConnection()
                break

            case "resend":
                const resend = createResendProvider(config as any)
                result = await resend.testConnection()
                break

            case "gupshup":
                const gupshup = createGupshupProvider(config as any)
                result = await gupshup.testConnection()
                break

            case "razorpay":
                const razorpay = createRazorpayProvider(config as any)
                result = await razorpay.testConnection()
                break

            case "stripe":
                const stripe = createStripeProvider(config as any)
                result = await stripe.testConnection()
                break

            case "aws-ses":
                const awsSes = createAWSSESProvider(config as any)
                result = await awsSes.testConnection()
                break

            case "zoom":
                const zoom = createZoomProvider(config as any)
                result = await zoom.testConnection()
                break

            case "exotel":
                const exotel = createExotelProvider(config as any)
                result = await exotel.testConnection()
                break

            case "azure-openai":
                const azureOpenAI = createAzureOpenAIProvider(config as any)
                result = await azureOpenAI.testConnection()
                break

            case "aws-s3":
                const awsS3 = createAWSS3Provider(config as any)
                result = await awsS3.testConnection()
                break

            case "google-analytics":
                const googleAnalytics = createGoogleAnalyticsProvider(config as any)
                result = await googleAnalytics.testConnection()
                break

            case "google-meet":
                const googleMeet = createGoogleMeetProvider(config as any)
                result = await googleMeet.testConnection()
                break

            case "paypal":
                const paypal = createPayPalProvider(config as any)
                result = await paypal.testConnection()
                break

            case "gcp-storage":
                const gcpStorage = createGCPStorageProvider(config as any)
                result = await gcpStorage.testConnection()
                break

            case "mixpanel":
                const mixpanel = createMixpanelProvider(config as any)
                result = await mixpanel.testConnection()
                break

            case "availity":
                const availity = createAvailityProvider(config as any)
                result = await availity.testConnection()
                break

            case "npci":
                const npci = createNPCIProvider(config as any)
                result = await npci.testConnection()
                break

            default:
                return NextResponse.json({ error: "Provider not supported yet" }, { status: 400 })
        }

        // Update integration status based on test result
        await prisma.integration.update({
            where: { id: params.id },
            data: {
                status: result.success ? "active" : "error",
                healthStatus: result.success ? "healthy" : "down",
                lastHealthCheck: new Date(),
            },
        })

        return NextResponse.json({ result })
    } catch (error: any) {
        console.error("Failed to test integration:", error)
        console.error("Error details:", {
            message: error.message,
            stack: error.stack,
            name: error.name,
        })

        return NextResponse.json({
            error: "Internal server error",
            details: process.env.NODE_ENV === "development" ? error.message : undefined
        }, { status: 500 })
    }
}
