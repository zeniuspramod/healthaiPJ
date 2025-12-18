
import { NextResponse } from "next/server"

export async function GET(request: Request) {
    try {
        const superAdminUrl = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000/api'
        const superAdminKey = process.env.SUPER_ADMIN_API_KEY || 'development-super-admin-key'

        const response = await fetch(`${superAdminUrl}/subscription-plans?available=true`, {
            headers: {
                'x-super-admin-key': superAdminKey,
                'Content-Type': 'application/json'
            },
            cache: 'no-store'
        })

        if (!response.ok) {
            console.error(`Failed to fetch plans: ${response.status} ${response.statusText}`)
            return NextResponse.json({ plans: [] }, { status: response.status })
        }

        const data = await response.json()
        return NextResponse.json(data)
    } catch (error) {
        console.error("Error fetching subscription plans:", error)
        return NextResponse.json(
            { error: "Failed to load subscription plans" },
            { status: 500 }
        )
    }
}
