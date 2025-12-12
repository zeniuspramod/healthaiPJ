import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { getDbClientForTenant } from '@/lib/db-client'
import { TenantConfigService } from '@/lib/services/tenant-config-service'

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
          // Determine tenant ID from subdomain or explicit tenantId
          let tenantId = credentials.tenantId as string
          
          if (!tenantId && credentials.subdomain) {
            // In a real implementation, you would look up tenant by subdomain
            // For now, we'll use the subdomain as tenantId
            tenantId = credentials.subdomain as string
          }

          if (!tenantId) {
            throw new Error('Tenant identification required')
          }

          // Get database client for the tenant
          const db = await getDbClientForTenant(tenantId)

          // Find user with role 'patient'
          const user = await db.user.findUnique({
            where: { 
              email: credentials.email as string,
            },
            include: {
              patient: true,
            },
          })

          if (!user) {
            return null
          }

          // Verify user is a patient
          if (user.role !== 'patient') {
            throw new Error('Access denied: Patient portal access only')
          }

          // Verify user belongs to the correct tenant
          if (user.tenantId !== tenantId) {
            throw new Error('Access denied: Invalid tenant')
          }

          // Verify password
          const isValidPassword = await bcrypt.compare(
            credentials.password as string,
            user.password
          )

          if (!isValidPassword) {
            return null
          }

          // Verify user is active
          if (!user.isActive) {
            throw new Error('Account is inactive')
          }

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