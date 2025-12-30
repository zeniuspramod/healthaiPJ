import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { ApplicationClient, ManagementClient } from '@healthai/database'
import { getServerSession } from 'next-auth'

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
            console.error(`Failed to fetch tenant config: ${response.status}`)
            return null
        }

        const config = await response.json()
        tenantConfigCache.set(tenantId, { config, expires: Date.now() + 5 * 60 * 1000 })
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
    if (['www', 'app', 'api', 'admin'].includes(subdomain)) return null
    return subdomain
}

// Get Tenant ID by subdomain
async function getTenantIdBySubdomain(subdomain: string): Promise<string | null> {
    try {
        const url = `${process.env.SUPER_ADMIN_API_BASE_URL}/tenants/by-subdomain/${subdomain}`
        const response = await fetch(url, {
            headers: { 'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}` }
        })

        if (!response.ok) return null
        const data = await response.json()
        return data.tenantId || null
    } catch (error) {
        console.error('Error fetching tenant ID:', error)
        return null
    }
}

// Create database client
function createDatabaseClient(tenantConfig: TenantConfig): ApplicationClient {
    const url = (tenantConfig.deploymentModel === 'isolated' && tenantConfig.databaseUrl)
        ? tenantConfig.databaseUrl
        : process.env.DATABASE_URL!

    return new ApplicationClient({
        datasources: { db: { url } },
        log: process.env.NODE_ENV === 'development' ? ['error'] : ['error'],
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
                if (!credentials?.email || !credentials?.password) return null

                try {
                    // 1. Subdomain Resolution
                    const host = req?.headers?.host
                    const subdomain = getTenantFromHost(host)

                    let prisma: ApplicationClient
                    let tenantConfig: TenantConfig | null = null

                    if (subdomain) {
                        const tenantId = await getTenantIdBySubdomain(subdomain)
                        if (!tenantId) return null

                        tenantConfig = await getTenantConfig(tenantId)
                        if (!tenantConfig) return null

                        prisma = createDatabaseClient(tenantConfig)
                    } else {
                        // Fallback for non-subdomain access (likely deprecated in prod but useful for dev)
                        prisma = new ApplicationClient({ datasources: { db: { url: process.env.DATABASE_URL } } })
                    }

                    // 2. User Lookup
                    const user = await prisma.user.findUnique({
                        where: { email: credentials.email as string }
                    })

                    if (!user || !user.isActive) {
                        await prisma.$disconnect()
                        return null
                    }

                    // 3. Verify Password
                    const isValid = await bcrypt.compare(credentials.password as string, user.password)
                    if (!isValid) {
                        await prisma.$disconnect()
                        return null
                    }

                    // 4. Verify Tenant (Shared DB only)
                    if (tenantConfig && tenantConfig.deploymentModel === 'shared') {
                        if (user.tenantId !== tenantConfig.tenantId) {
                            await prisma.$disconnect()
                            return null
                        }
                    }

                    await prisma.$disconnect()

                    // 5. Return User Session Data
                    return {
                        id: user.id,
                        email: user.email,
                        name: `${user.firstName} ${user.lastName}`,
                        role: user.role,
                        tenantId: user.tenantId,
                        subdomain: subdomain || undefined,
                        tenantType: tenantConfig?.type,
                        licenses: ['diagnostic'], // Default license for now
                    }
                } catch (error) {
                    console.error('Auth error:', error)
                    return null
                }
            },
        }),
    ],
    callbacks: {
        async jwt({ token, user }) {
            if (user) {
                token.id = user.id
                token.role = (user as any).role
                token.tenantId = (user as any).tenantId
                token.subdomain = (user as any).subdomain
                token.portal = 'diagnostic'
            }
            return token
        },
        async session({ session, token }) {
            if (session.user) {
                (session.user as any).id = token.id as string
                    ; (session.user as any).role = token.role as string
                    ; (session.user as any).tenantId = token.tenantId as string
                    ; (session.user as any).subdomain = token.subdomain as string
                    ; (session.user as any).portal = token.portal as string
            }
            return session
        },
    },
    secret: process.env.NEXTAUTH_SECRET,
    pages: {
        signIn: '/login'
    },
    session: {
        strategy: 'jwt',
    }
}

const handler = NextAuth(authOptions)
export default handler

export const auth = () => getServerSession(authOptions)
export const getCurrentUser = async () => {
    const session = await getServerSession(authOptions)
    return session?.user
}
