import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "../../../../lib/auth"
import { PlatformIntegrationService } from "@healthai/services"

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { prompt, context } = await req.json()

        if (!prompt) {
            return new NextResponse("Missing prompt", { status: 400 })
        }

        const generatedContent = await PlatformIntegrationService.generateContent(prompt, context)

        return NextResponse.json({ content: generatedContent })
    } catch (error) {
        console.error("Failed to generate content:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
