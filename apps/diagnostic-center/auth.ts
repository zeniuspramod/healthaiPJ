import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { DiagnosticClient, ManagementClient } from '@healthai/database'
import { getServerSession } from 'next-auth'
import { getSessionService, initializeSessionService } from '@healthai/services'

// Initialize session service on startup
initializeSessionService()

// Tenant Configuration Interface
interface TenantConfig {
    tenantId: string
    tenantName: string
    deploymentModel: 'shared' | 'isolated'
    databaseUrl?: string
    subdomain?: string
    type: 'hospital' | 'clinic' | 'practice' | 'diagnostic_center'
}

// Cache for tenant configurations (5 minute TTL)
const tenantConfigCache = new Map<string, { config: TenantConfig; expires: number }>()

// Get tenant configuration from Super Admin API
async function getTenantConfig(tenantId: string): Promise<TenantConfig | null> {
    // Check cache first
    const cached = tenantConfigCache.get(tenantId)
    if (cached && cached.expires > Date.now()) {
        return cached.config
    }

    try {
        const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/tenants/${tenantId}/config`, {
            headers: {
                'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
            }
        })

        if (!response.ok) {
            console.error(`Failed to fetch tenant config for ${tenantId}: ${response.status}`)
            return null
        }

        const config = await response.json()

        // Cache for 5 minutes
        tenantConfigCache.set(tenantId, {
            config,
            expires: Date.now() + 5 * 60 * 1000
        })

        return config
    } catch (error) {
        console.error('Error fetching tenant config:', error)
        return null
    }
}

// Get tenant from subdomain
function getTenantFromHost(host: string | null): string | null {
    if (!host) return null

    const parts = host.split('.')
    if (parts.length < 2) return null

    const subdomain = parts[0]

    // Skip common subdomains
    if (['www', 'app', 'api', 'admin', 'localhost'].includes(subdomain)) {
        // Handle localhost scenarios (e.g. lab.localhost)
        if (subdomain === 'localhost') return null;
        return subdomain;
    }

    if (host.includes('localhost')) {
        return subdomain;
    }

    // Validate subdomain format
    if (!/^[a-z0-9-]+$/.test(subdomain)) {
        return null
    }

    return subdomain
}

// Get tenant ID by subdomain from Super Admin API
async function getTenantIdBySubdomain(subdomain: string): Promise<string | null> {
    try {
        const url = `${process.env.SUPER_ADMIN_API_BASE_URL}/tenants/by-subdomain/${subdomain}`
        console.log(`[DiagnosticAuth] Fetching Tenant ID from: ${url}`)

        const response = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
            }
        })

        if (!response.ok) {
            console.error(`[DiagnosticAuth] Failed to fetch tenant ID. Status: ${response.status}`)
            return null
        }

        const tenantData = await response.json()
        return tenantData.tenantId || null
    } catch (error) {
        console.error('[DiagnosticAuth] Error fetching tenant ID by subdomain:', error)
        return null
    }
}

// Create database client for tenant
function createDatabaseClient(tenantConfig: TenantConfig): DiagnosticClient {
    let databaseUrl: string

    if (tenantConfig.deploymentModel === 'isolated' && tenantConfig.databaseUrl) {
        databaseUrl = tenantConfig.databaseUrl
    } else {
        // Use shared diagnostic database
        databaseUrl = process.env.DIAGNOSTIC_DATABASE_URL || process.env.DATABASE_URL!
    }

    return new DiagnosticClient({
        datasources: {
            db: {
                url: databaseUrl,
            },
        },
        log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    })
}

export const authOptions: NextAuthOptions = {
    providers: [
        CredentialsProvider({
            name: 'Credentials',
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            async authorize(credentials, req) {
                if (!credentials?.email || !credentials?.password) {
                    return null
                }

                try {
                    console.log('[DiagnosticAuth] Starting authorization...')
                    let tenantConfig: TenantConfig | null = null
                    let prisma: DiagnosticClient

                    // Check if request has subdomain
                    const host = req?.headers?.host
                    const subdomain = getTenantFromHost(host)
                    console.log(`[DiagnosticAuth] Host: ${host}, Subdomain: ${subdomain}`)

                    if (subdomain) {
                        // Step 1: Get tenant ID from subdomain
                        const tenantId = await getTenantIdBySubdomain(subdomain)
                        if (!tenantId) {
                            console.error(`[DiagnosticAuth] Tenant not found for subdomain: ${subdomain}`)
                            throw new Error('Tenant not found')
                        }

                        // Step 2: Get tenant configuration
                        tenantConfig = await getTenantConfig(tenantId)
                        if (!tenantConfig) {
                            console.error(`[DiagnosticAuth] Tenant config not found for ID: ${tenantId}`)
                            throw new Error('Tenant configuration error')
                        }

                        // --- CRITICAL CHECK: DIAGNOSTIC CENTER ONLY ---
                        if (tenantConfig.type !== 'diagnostic_center') {
                            console.error(`[DiagnosticAuth] Access Denied. Tenant Type is ${tenantConfig.type}, expected diagnostic_center`)
                            throw new Error('Access Denied: This portal is for Diagnostic Centers only.')
                        }
                        // ----------------------------------------------

                        // Step 3: Create database client
                        prisma = createDatabaseClient(tenantConfig)
                    } else {
                        // We do not support direct login without subdomain for now in this app
                        console.error('[DiagnosticAuth] No subdomain detected. Direct access not allowed.')
                        throw new Error('Please access via your Tenant Subdomain.')
                    }

                    // Find user
                    const user = await prisma.user.findUnique({
                        where: { email: credentials.email as string },
                    })

                    if (!user) {
                        await prisma.$disconnect()
                        return null
                    }

                    if (!user.isActive) {
                        await prisma.$disconnect()
                        throw new Error('User account is inactive.')
                    }

                    // Verify password
                    const isPasswordValid = await bcrypt.compare(
                        credentials.password as string,
                        user.password
                    )

                    if (!isPasswordValid) {
                        await prisma.$disconnect()
                        return null
                    }

                    await prisma.$disconnect()

                    // Create session using SessionService
                    const sessionService = getSessionService()
                    const tenantId = tenantConfig ? tenantConfig.tenantId : user.tenantId
                    const session = await sessionService.createSession({
                        portal: 'diagnostic_center',
                        userId: user.id,
                        tenantId,
                        ipAddress: req?.headers?.['x-forwarded-for'] as string || req?.headers?.['x-real-ip'] as string,
                        userAgent: req?.headers?.['user-agent'] as string
                    })

                    console.log('[DiagnosticAuth] Session created:', session.id)

                    // Return user data
                    return {
                        id: user.id,
                        email: user.email,
                        name: `${user.firstName} ${user.lastName}`,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        role: user.role,
                        tenantId,
                        subdomain: subdomain,
                        tenantType: tenantConfig ? tenantConfig.type : undefined,
                        tenantName: tenantConfig ? tenantConfig.tenantName : undefined,
                        sessionToken: session.sessionToken,
                        refreshToken: session.refreshToken,
                        sessionId: session.id
                    }
                } catch (error) {
                    console.error('[DiagnosticAuth] Critical Auth error:', error)
                    throw error
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user, trigger }) {
            if (user) {
                // On sign in, store session tokens
                token.id = user.id
                token.firstName = (user as any).firstName
                token.lastName = (user as any).lastName
                token.role = (user as any).role
                token.tenantId = (user as any).tenantId
                token.subdomain = (user as any).subdomain
                token.tenantType = (user as any).tenantType
                token.tenantName = (user as any).tenantName
                token.portal = 'diagnostic_center'
                token.sessionToken = (user as any).sessionToken
                token.refreshToken = (user as any).refreshToken
                token.sessionId = (user as any).sessionId
            }

            // Validate session on each request
            if (token.sessionToken && trigger !== 'signIn') {
                try {
                    const sessionService = getSessionService()
                    const validSession = await sessionService.validateSession(
                        token.sessionToken as string,
                        'diagnostic_center',
                        token.tenantId as string
                    )

                    // Update token with latest session data
                    token.id = validSession.userId
                    token.role = validSession.user.role
                } catch (error) {
                    console.error('[DiagnosticAuth] Session validation failed:', error)
                    // Session invalid - return token with error to trigger signout in session callback
                    return { ...token, error: "SessionExpired" }
                }
            }

            return token
        },
        async session({ session, token }) {
            // If token is invalid or session expired, return minimal session
            // to prevent "Cannot convert undefined or null to object" error
            if (!token || token.error === "SessionExpired") {
                // Return a minimal valid session structure
                // Client will detect missing user and redirect to login
                return {
                    user: null as any,
                    expires: new Date(0).toISOString() // Expired date
                }
            }

            if (session.user) {
                (session.user as any).id = token.id as string
                    ; (session.user as any).firstName = token.firstName as string
                    ; (session.user as any).lastName = token.lastName as string
                    ; (session.user as any).role = token.role as string
                    ; (session.user as any).tenantId = token.tenantId as string
                    ; (session.user as any).subdomain = token.subdomain as string
                    ; (session.user as any).tenantType = token.tenantType as string
                    ; (session.user as any).tenantName = token.tenantName as string
                    ; (session.user as any).portal = token.portal as string
                    ; (session as any).sessionToken = token.sessionToken
                    ; (session as any).sessionId = token.sessionId
            }
            return session
        },
    },
    events: {
        async signOut({ token }) {
            // Revoke session on sign out
            if (token?.sessionId && token?.tenantId) {
                try {
                    const sessionService = getSessionService()
                    await sessionService.revokeSession(
                        token.sessionId as string,
                        'diagnostic_center',
                        'user_logout',
                        token.tenantId as string,
                        token.sessionToken as string // Pass token for cache cleanup
                    )
                    console.log('[DiagnosticAuth] Session revoked on signout')
                } catch (error) {
                    console.error('[DiagnosticAuth] Error revoking session:', error)
                }
            }
        }
    },
    secret: process.env.NEXTAUTH_SECRET,
    pages: {
        signIn: '/login'
    },
    session: {
        strategy: 'jwt',
        maxAge: 30 * 60, // 30 minutes (matches session config)
    },
}

const handler = NextAuth(authOptions)
export default handler
export const auth = () => getServerSession(authOptions)
