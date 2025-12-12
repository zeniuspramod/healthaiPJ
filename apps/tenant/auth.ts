import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { PrismaClient } from '@prisma/client'
import { getServerSession } from 'next-auth'

// Tenant Configuration Interface
interface TenantConfig {
  tenantId: string
  tenantName: string
  deploymentModel: 'shared' | 'isolated'
  databaseUrl?: string
  subdomain?: string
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
    const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/tenants/${tenantId}/config`, {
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
  if (['www', 'app', 'api', 'admin'].includes(subdomain)) {
    return null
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
    const response = await fetch(`${process.env.SUPER_ADMIN_API_BASE_URL}/api/tenants/by-subdomain/${subdomain}`, {
      headers: {
        'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
      }
    })

    if (!response.ok) {
      return null
    }

    const tenantData = await response.json()
    return tenantData.tenantId || null
  } catch (error) {
    console.error('Error fetching tenant ID by subdomain:', error)
    return null
  }
}

// Create database client for tenant
function createDatabaseClient(tenantConfig: TenantConfig): PrismaClient {
  let databaseUrl: string

  if (tenantConfig.deploymentModel === 'isolated' && tenantConfig.databaseUrl) {
    databaseUrl = tenantConfig.databaseUrl
  } else {
    // Use shared database
    databaseUrl = process.env.DATABASE_URL!
  }

  return new PrismaClient({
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
                    let tenantConfig: TenantConfig | null = null
                    let prisma: PrismaClient

                    // Check if request has subdomain
                    const host = req?.headers?.host
                    const subdomain = getTenantFromHost(host)

                    if (subdomain) {
                        // Subdomain-based authentication - CORRECT WORKFLOW
                        console.log(`Authenticating via subdomain: ${subdomain}`)
                        
                        // Step 1: Get tenant ID from subdomain
                        const tenantId = await getTenantIdBySubdomain(subdomain)
                        if (!tenantId) {
                            console.error(`Tenant not found for subdomain: ${subdomain}`)
                            return null
                        }
                        
                        // Step 2: Get tenant configuration using tenant ID
                        tenantConfig = await getTenantConfig(tenantId)
                        if (!tenantConfig) {
                            console.error(`Tenant config not found for tenant ID: ${tenantId}`)
                            return null
                        }

                        // Step 3: Create database client based on tenant configuration
                        prisma = createDatabaseClient(tenantConfig)
                    } else {
                        // Fallback to shared database (no subdomain)
                        console.log('Authenticating via shared database (no subdomain)')
                        prisma = new PrismaClient({
                            datasources: {
                                db: {
                                    url: process.env.DATABASE_URL,
                                },
                            },
                            log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
                        })
                    }

                    // Find user in the appropriate database
                    const user = await prisma.user.findUnique({
                        where: { email: credentials.email as string },
                    })

                    if (!user || !user.isActive) {
                        await prisma.$disconnect()
                        return null
                    }

                    // Exclude patient role - patients should use the Patient Portal
                    if (user.role === 'patient') {
                        await prisma.$disconnect()
                        throw new Error('Patients should use the Patient Portal to log in.')
                    }

                    // For subdomain-based auth, verify user belongs to the tenant
                    if (tenantConfig && tenantConfig.deploymentModel === 'shared') {
                        if (user.tenantId !== tenantConfig.tenantId) {
                            console.error(`User ${user.email} does not belong to tenant ${tenantConfig.tenantId}`)
                            await prisma.$disconnect()
                            return null
                        }
                    }

                    // Verify password
                    const isPasswordValid = await bcrypt.compare(
                        credentials.password as string,
                        user.password
                    )

                    await prisma.$disconnect()

                    if (!isPasswordValid) {
                        return null
                    }

                    // Return user data for JWT
                    return {
                        id: user.id,
                        email: user.email,
                        name: `${user.firstName} ${user.lastName}`,
                        role: user.role,
                        tenantId: tenantConfig ? tenantConfig.tenantId : user.tenantId,
                        subdomain: subdomain,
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
                // Add portal-specific claim
                token.portal = 'tenant'
            }
            return token
        },
        async session({ session, token }) {
            if (session.user) {
                (session.user as any).id = token.id as string
                ;(session.user as any).role = token.role as string
                ;(session.user as any).tenantId = token.tenantId as string
                ;(session.user as any).subdomain = token.subdomain as string
                // Add portal-specific claim to session
                ;(session.user as any).portal = token.portal as string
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
    },
}

const handler = NextAuth(authOptions)

export default handler

// For compatibility with other parts of the app that need auth functions
export const auth = () => getServerSession(authOptions)
