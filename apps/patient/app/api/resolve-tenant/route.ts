
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url)
        const subdomain = searchParams.get('subdomain')

        if (!subdomain) {
            return NextResponse.json({ error: 'Subdomain is required' }, { status: 400 })
        }

        const superAdminUrl = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000'

        // In a real scenario, you might need an API key to talk to Super Admin
        // The Patient App might not have the same full access as Tenant App, 
        // but for public subdomain check, it should be open or use a public key.
        // Assuming the same endpoint as Tenant App usage: /api/subdomains/check

        // Use the endpoint that resolves to tenant ID
        const superAdminBase = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000'
        // Normalize: remove trailing slash and trailing /api
        const baseUrl = superAdminBase.replace(/\/$/, '').replace(/\/api$/, '')
        const targetUrl = `${baseUrl}/api/tenants/by-subdomain/${subdomain}`

        console.log(`[ResolveTenant] Resolving info for subdomain: ${subdomain}`)
        console.log(`[ResolveTenant] Fetching from: ${targetUrl}`)

        const response = await fetch(targetUrl, {
            headers: {
                'Content-Type': 'application/json',
                // Use a key if available, or try without if public. 
                // Given Tenant App uses a key, we probably should too. 
                // Attempting to read from env or fallback to empty string (which might fail if key is enforced)
                'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY || ''}`
            }
        })

        console.log(`[ResolveTenant] Response Status: ${response.status}`)

        if (!response.ok) {
            if (response.status === 401) {
                console.error('[ResolveTenant] 401 Unauthorized. Please check SUPER_ADMIN_API_KEY in .env')
                return NextResponse.json({ error: 'Configuration Error: Invalid API Key' }, { status: 401 })
            }
            // If 404, it might mean tenant not found
            if (response.status === 404) {
                return NextResponse.json({ error: 'Clinic not found' }, { status: 404 })
            }
            return NextResponse.json({ error: 'Failed to resolve clinic' }, { status: response.status })
        }

        const data = await response.json()

        // Data should contain tenantId
        if (!data.tenantId) {
            return NextResponse.json({ error: 'Invalid clinic configuration' }, { status: 500 })
        }

        return NextResponse.json({
            tenantId: data.tenantId,
            tenantName: data.name || data.tenantName || 'Your Clinic', // Fallback
        })

    } catch (error) {
        console.error('Tenant Resolution Error:', error)
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
    }
}
