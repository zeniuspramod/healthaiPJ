import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "../../../../lib/auth"
import { CommunicationTemplateService, UpdateCommunicationTemplateInput } from "@healthai/services"

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        // Await params for Next.js 15
        const { id } = await params

        const template = await CommunicationTemplateService.getTemplate(id)
        if (!template) {
            return new NextResponse("Not Found", { status: 404 })
        }

        return NextResponse.json(template)
    } catch (error) {
        console.error("Failed to get template:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        const body = await req.json()
        const input: UpdateCommunicationTemplateInput = {
            id,
            ...body
        }

        const template = await CommunicationTemplateService.updateTemplate(input)
        return NextResponse.json(template)
    } catch (error) {
        console.error("Failed to update template:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { id } = await params
        await CommunicationTemplateService.deleteTemplate(id)
        return new NextResponse(null, { status: 204 })
    } catch (error) {
        console.error("Failed to delete template:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
