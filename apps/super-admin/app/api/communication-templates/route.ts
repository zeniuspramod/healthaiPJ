import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "../../../lib/auth"
import { CommunicationTemplateService, CreateCommunicationTemplateInput } from "@healthai/services"

export async function GET(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const { searchParams } = new URL(req.url)
        const type = searchParams.get('type') as any
        const category = searchParams.get('category') || undefined
        const search = searchParams.get('search') || undefined
        const page = parseInt(searchParams.get('page') || '1')
        const pageSize = parseInt(searchParams.get('pageSize') || '10')

        const result = await CommunicationTemplateService.listTemplates({
            type,
            category,
            search,
            page,
            pageSize
        })

        return NextResponse.json(result)
    } catch (error) {
        console.error("Failed to list templates:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await getCurrentUser()
        if (!session?.user) {
            return new NextResponse("Unauthorized", { status: 401 })
        }

        const body = await req.json()
        const input: CreateCommunicationTemplateInput = {
            ...body,
            createdBy: session.user.id
        }

        const template = await CommunicationTemplateService.createTemplate(input)
        return NextResponse.json(template)
    } catch (error) {
        console.error("Failed to create template:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
}
