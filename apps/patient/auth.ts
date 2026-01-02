import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import { getSessionService, initializeSessionService } from '@healthai/services'

// Initialize session service on startup
initializeSessionService()

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        tenantId: { label: 'Tenant ID', type: 'text', optional: true },
        subdomain: { label: 'Subdomain', type: 'text', optional: true },
      },
      async authorize(credentials, req) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        try {
          // Determine tenant ID from explicit tenantId or resolve from subdomain
          let tenantId = credentials.tenantId as string

          if (!tenantId && credentials.subdomain) {
            try {
              const superAdminBase = process.env.SUPER_ADMIN_API_BASE_URL || 'http://localhost:3000'
              const baseUrl = superAdminBase.replace(/\/$/, '').replace(/\/api$/, '')
              const res = await fetch(`${baseUrl}/api/tenants/by-subdomain/${credentials.subdomain}`, {
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${process.env.SUPER_ADMIN_API_KEY || ''}`
                }
              })

              if (res.ok) {
                const data = await res.json()
                if (data.tenantId) {
                  tenantId = data.tenantId
                }
              }
            } catch (e) {
              console.error('Failed to resolve subdomain in auth', e)
            }
          }

          if (!tenantId) {
            throw new Error('Tenant identification required')
          }

          // Use Shared Services
          const { getTenantContext } = await import('@healthai/database')
          const { AuthService } = await import('@healthai/services')

          const { db } = await getTenantContext(tenantId)
          const authService = new AuthService(db, tenantId)

          const user = await authService.validatePatient(
            credentials.email as string,
            credentials.password as string
          )

          if (!user) return null

          // Create session using SessionService
          const sessionService = getSessionService()
          const session = await sessionService.createSession({
            portal: 'patient',
            userId: user.id,
            tenantId,
            ipAddress: req?.headers?.['x-forwarded-for'] as string || req?.headers?.['x-real-ip'] as string,
            userAgent: req?.headers?.['user-agent'] as string
          })

          console.log('[PatientAuth] Session created:', session.id)

          // Return user data for session
          return {
            id: user.id,
            email: user.email,
            name: `${user.firstName} ${user.lastName}`,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            tenantId: user.tenantId,
            patientId: user.patientId,
            avatar: user.avatar,
            sessionToken: session.sessionToken,
            refreshToken: session.refreshToken,
            sessionId: session.id
          }
        } catch (error) {
          console.error('Authentication error:', error)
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
        token.role = user.role
        token.tenantId = user.tenantId
        token.patientId = user.patientId
        token.firstName = user.firstName
        token.lastName = user.lastName
        token.portal = 'patient'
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
            'patient',
            token.tenantId as string
          )

          // Update token with latest session data
          token.id = validSession.userId
          token.role = validSession.user.role
        } catch (error) {
          console.error('[PatientAuth] Session validation failed:', error)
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

      if (token) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.tenantId = token.tenantId as string
        session.user.patientId = token.patientId as string
        session.user.firstName = token.firstName as string
        session.user.lastName = token.lastName as string
        session.user.portal = token.portal as string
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
            'patient',
            'user_logout',
            token.tenantId as string
          )
          console.log('[PatientAuth] Session revoked on signout')
        } catch (error) {
          console.error('[PatientAuth] Error revoking session:', error)
        }
      }
    }
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 60 * 60, // 1 hour (matches session config)
  },
  secret: process.env.NEXTAUTH_SECRET,
})
