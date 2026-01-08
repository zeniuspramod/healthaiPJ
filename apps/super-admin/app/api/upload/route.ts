import { NextRequest, NextResponse } from "next/server"
import { withSuperAdmin } from "@/lib/super-admin-auth"
import { StorageService } from "@healthai/services"

export const POST = withSuperAdmin(async (request: Request) => {
    try {
        const formData = await request.formData()
        const file = formData.get("file") as File

        if (!file) {
            return new NextResponse("No file provided", { status: 400 })
        }

        const buffer = Buffer.from(await file.arrayBuffer())
        const filename = `templates/${Date.now()}-${file.name}`
        const contentType = file.type

        const result = await StorageService.uploadFile(filename, buffer, contentType)

        if (!result.success) {
            return new NextResponse(result.error || "Upload failed", { status: 500 })
        }

        return NextResponse.json({ url: result.url })
    } catch (error: any) {
        console.error("Upload error:", error)
        return new NextResponse("Internal Server Error", { status: 500 })
    }
})
