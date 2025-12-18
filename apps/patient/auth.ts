import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'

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
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        try {
          // Determine tenant ID from explicit tenantId or resolve from subdomain
          let tenantId = credentials.tenantId as string

          if (!tenantId && credentials.subdomain) {
            // ... (Keep existing subdomain resolution logic or move it to a service eventually)
            // For now, assume it works as is, or I need to import the resolution logic.
            // The existing code has explicit fetch here. I'll keep it for now.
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
          }
        } catch (error) {
          console.error('Authentication error:', error)
          return null
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id
        token.role = user.role
        token.tenantId = user.tenantId
        token.patientId = user.patientId
        token.firstName = user.firstName
        token.lastName = user.lastName
        token.portal = 'patient' // Portal-specific claim
      }
      return token
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.tenantId = token.tenantId as string
        session.user.patientId = token.patientId as string
        session.user.firstName = token.firstName as string
        session.user.lastName = token.lastName as string
        session.user.portal = token.portal as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 15 * 60, // 15 minutes for security
  },
  secret: process.env.NEXTAUTH_SECRET,
})