import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import prisma from "@/lib/db"
import { decryptConfig } from "@/lib/integrations/encryption"
import { createOpenAIProvider } from "@/lib/integrations/providers/openai"
import { createTwilioProvider } from "@/lib/integrations/providers/twilio"
import { createSendGridProvider } from "@/lib/integrations/providers/sendgrid"
import { IntegrationConfigService } from "@/lib/services/integration-config-service"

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
                const { createAnthropicProvider } = await import("@/lib/integrations/providers/anthropic")
                const anthropic = createAnthropicProvider(config as any)
                result = await anthropic.testConnection()
                break

            case "gemini":
                const { createGeminiProvider } = await import("@/lib/integrations/providers/gemini")
                const gemini = createGeminiProvider(config as any)
                result = await gemini.testConnection()
                break

            case "twilio":
                const twilio = createTwilioProvider(config as any)
                result = await twilio.testConnection()
                break

            case "whatsapp":
                const { createWhatsAppProvider } = await import("@/lib/integrations/providers/whatsapp")
                const whatsapp = createWhatsAppProvider(config as any)
                result = await whatsapp.testConnection()
                break

            case "telegram":
                const { createTelegramProvider } = await import("@/lib/integrations/providers/telegram")
                const telegram = createTelegramProvider(config as any)
                result = await telegram.testConnection()
                break

            case "daily":
                const { createDailyProvider } = await import("@/lib/integrations/providers/daily")
                const daily = createDailyProvider(config as any)
                result = await daily.testConnection()
                break

            case "sendgrid":
                const sendgrid = createSendGridProvider(config as any)
                result = await sendgrid.testConnection()
                break

            case "resend":
                const { createResendProvider } = await import("@/lib/integrations/providers/resend")
                const resend = createResendProvider(config as any)
                result = await resend.testConnection()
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
