import NextAuth, { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { ApplicationClient, ManagementClient, type ManagementTypes } from '@healthai/database'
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
    const url = `${process.env.SUPER_ADMIN_API_BASE_URL}/tenants/by-subdomain/${subdomain}`
    console.log(`[Auth] Fetching Tenant ID from: ${url}`)

    const response = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY}`
      }
    })

    console.log(`[Auth] Response Status: ${response.status}`)

    if (!response.ok) {
      const text = await response.text()
      console.error(`[Auth] Failed to fetch tenant ID. Status: ${response.status}, Body: ${text}`)
      return null
    }

    const tenantData = await response.json()
    console.log(`[Auth] Tenant Data received:`, JSON.stringify(tenantData))
    return tenantData.tenantId || null
  } catch (error) {
    console.error('[Auth] Error fetching tenant ID by subdomain:', error)
    return null
  }
}

// Create database client for tenant
function createDatabaseClient(tenantConfig: TenantConfig): ApplicationClient {
  let databaseUrl: string

  if (tenantConfig.deploymentModel === 'isolated' && tenantConfig.databaseUrl) {
    databaseUrl = tenantConfig.databaseUrl
  } else {
    // Use shared database
    databaseUrl = process.env.DATABASE_URL!
  }

  return new ApplicationClient({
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
          console.log('[Auth] Starting authorization...')
          let tenantConfig: TenantConfig | null = null
          let prisma: ApplicationClient

          // Check if request has subdomain
          const host = req?.headers?.host
          const subdomain = getTenantFromHost(host)
          console.log(`[Auth] Host: ${host}, Subdomain: ${subdomain}`)

          if (subdomain) {
            // Subdomain-based authentication - CORRECT WORKFLOW
            console.log(`[Auth] Authenticating via subdomain: ${subdomain}`)

            // Step 1: Get tenant ID from subdomain
            const tenantId = await getTenantIdBySubdomain(subdomain)
            if (!tenantId) {
              console.error(`[Auth] Tenant not found for subdomain: ${subdomain}`)
              return null
            }
            console.log(`[Auth] Found Tenant ID: ${tenantId}`)

            // Step 2: Get tenant configuration using tenant ID
            tenantConfig = await getTenantConfig(tenantId)
            if (!tenantConfig) {
              console.error(`[Auth] Tenant config not found for tenant ID: ${tenantId}`)
              return null
            }
            console.log(`[Auth] Loaded Tenant Config. Model: ${tenantConfig.deploymentModel}`)

            // Step 3: Create database client based on tenant configuration
            prisma = createDatabaseClient(tenantConfig)
            // Log connection info (masked)
            // @ts-ignore
            const dbUrl = prisma._engineConfig?.datasources?.[0]?.url || 'unknown'
            console.log(`[Auth] Connecting to DB: ${dbUrl.substring(0, 15)}...`)
          } else {
            // Fallback to shared database (no subdomain)
            console.log('[Auth] Authenticating via shared database (no subdomain)')
            prisma = new ApplicationClient({
              datasources: {
                db: {
                  url: process.env.DATABASE_URL,
                },
              },
              log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
            })
          }

          // Find user in the appropriate database
          console.log(`[Auth] Looking up user email: ${credentials.email}`)
          const user = await prisma.user.findUnique({
            where: { email: credentials.email as string },
          })

          if (!user) {
            console.error(`[Auth] User not found: ${credentials.email}`)
            await prisma.$disconnect()
            return null
          }
          console.log(`[Auth] User found: ${user.id}, Role: ${user.role}, IsActive: ${user.isActive}`)

          if (!user.isActive) {
            console.error(`[Auth] User is inactive`)
            await prisma.$disconnect()
            return null
          }

          // Exclude patient role - patients should use the Patient Portal
          if (user.role === 'patient') {
            console.error(`[Auth] User is patient, rejecting`)
            await prisma.$disconnect()
            throw new Error('Patients should use the Patient Portal to log in.')
          }

          // For subdomain-based auth, verify user belongs to the tenant
          if (tenantConfig && tenantConfig.deploymentModel === 'shared') {
            if (user.tenantId !== tenantConfig.tenantId) {
              console.error(`[Auth] User ${user.email} does not belong to tenant ${tenantConfig.tenantId}`)
              await prisma.$disconnect()
              return null
            }
          }

          // Verify password
          const isPasswordValid = await bcrypt.compare(
            credentials.password as string,
            user.password
          )

          if (!isPasswordValid) {
            console.error(`[Auth] Invalid password for ${credentials.email}`)
            await prisma.$disconnect()
            return null
          }
          console.log(`[Auth] Credentials valid. Logging in.`)

          // Fetch Active Licenses for the Tenant (From Management DB)
          console.log(`[Auth] Fetching active licenses for tenant: ${user.tenantId}`)

          const managementDb = new ManagementClient({
            datasources: {
              db: {
                url: process.env.MANAGEMENT_DATABASE_URL || process.env.DATABASE_URL
              }
            }
          })

          const activeLicenses = await managementDb.subscriptionLicense.findMany({
            where: {
              subscription: {
                tenantId: user.tenantId,
                status: 'active',
              },
              isActive: true,
              OR: [
                { expiresAt: null },
                { expiresAt: { gt: new Date() } }
              ]
            },
            include: {
              licenseType: true
            }
          })

          const licenseKeys = activeLicenses.map(al => al.licenseType.key)
          console.log(`[Auth] Found ${licenseKeys.length} active licenses`)

          await prisma.$disconnect()
          await managementDb.$disconnect()

          // Create session using SessionService
          const sessionService = getSessionService()
          const tenantId = tenantConfig ? tenantConfig.tenantId : user.tenantId
          const session = await sessionService.createSession({
            portal: 'tenant',
            userId: user.id,
            tenantId,
            ipAddress: req?.headers?.['x-forwarded-for'] as string || req?.headers?.['x-real-ip'] as string,
            userAgent: req?.headers?.['user-agent'] as string
          })

          console.log('[Auth] Session created:', session.id)

          // Return user data for JWT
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
            licenses: licenseKeys,
            sessionToken: session.sessionToken,
            refreshToken: session.refreshToken,
            sessionId: session.id
          }
        } catch (error) {
          console.error('[Auth] Critical Auth error:', error)
          return null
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
        token.capabilities = (user as any).capabilities
        token.portal = 'tenant'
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
            'tenant',
            token.tenantId as string
          )

          // Update token with latest session data
          token.id = validSession.userId
          token.role = validSession.user.role
        } catch (error) {
          console.error('[Auth] Session validation failed:', error)
          // Session invalid - force re-login
          return null as any
        }
      }

      return token
    },
    async session({ session, token }) {
      if (!token) {
        return session
      }

      if (session.user) {
        (session.user as any).id = token.id as string
          ; (session.user as any).firstName = token.firstName as string
          ; (session.user as any).lastName = token.lastName as string
          ; (session.user as any).role = token.role as string
          ; (session.user as any).tenantId = token.tenantId as string
          ; (session.user as any).subdomain = token.subdomain as string
          ; (session.user as any).tenantType = token.tenantType as string
          ; (session.user as any).capabilities = token.capabilities as Record<string, boolean | number>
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
            'tenant',
            'user_logout',
            token.tenantId as string
          )
          console.log('[Auth] Session revoked on signout')
        } catch (error) {
          console.error('[Auth] Error revoking session:', error)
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

// For compatibility with other parts of the app that need auth functions
export const auth = () => getServerSession(authOptions)

export const getCurrentUser = async () => {
  const session = await getServerSession(authOptions)
  return session?.user
}
