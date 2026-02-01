import { NextResponse } from "next/server"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const subdomain = searchParams.get("subdomain")

    if (!subdomain) {
      return NextResponse.json({ error: "Subdomain is required" }, { status: 400 })
    }

    // eslint-disable-next-line no-restricted-syntax -- Fallback URL for development only, production must set SUPER_ADMIN_API_BASE_URL
    const superAdminUrl = process.env.SUPER_ADMIN_API_BASE_URL || "http://localhost:3000/api"
    const apiKey = process.env.SUPER_ADMIN_API_KEY || ""

    // Call Super Admin API
    const response = await fetch(`${superAdminUrl}/subdomains/check?subdomain=${subdomain}`, {
      headers: {
        "x-super-admin-key": apiKey,
        "Content-Type": "application/json",
      },
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json(data, { status: response.status })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Proxy error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
