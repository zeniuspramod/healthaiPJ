import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'
import type { NextAuthConfig } from 'next-auth'
import { getSessionService, initializeSessionService } from '@healthai/services'

// Initialize session service on startup
initializeSessionService()

export const authConfig: NextAuthConfig = {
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

        console.log(`[Auth] Attempting login for: ${credentials.email}`)

        try {
          const superAdmin = await prisma.superAdmin.findUnique({
            where: { email: credentials.email as string },
          })

          console.log(`[Auth] User lookup result: ${superAdmin ? 'Found' : 'Not Found'}`)

          if (!superAdmin) {
            console.log('[Auth] User not found')
            return null
          }

          if (!superAdmin.isActive) {
            console.log('[Auth] User inactive')
            throw new Error('Your account has been deactivated. Please contact support.')
          }

          const isPasswordValid = await bcrypt.compare(
            credentials.password as string,
            superAdmin.password
          )

          console.log(`[Auth] Password valid: ${isPasswordValid}`)

          if (!isPasswordValid) {
            return null
          }

          // Create session using SessionService
          const sessionService = getSessionService()
          const session = await sessionService.createSession({
            portal: 'super_admin',
            userId: superAdmin.id,
            ipAddress: req?.headers?.['x-forwarded-for'] as string || req?.headers?.['x-real-ip'] as string,
            userAgent: req?.headers?.['user-agent'] as string
          })

          console.log('[Auth] Session created:', session.id)

          return {
            id: superAdmin.id,
            email: superAdmin.email,
            name: `${superAdmin.firstName} ${superAdmin.lastName}`,
            role: superAdmin.role,
            portal: 'super-admin',
            sessionToken: session.sessionToken,
            refreshToken: session.refreshToken,
            sessionId: session.id
          }
        } catch (error) {
          console.error('[Auth] Error in authorize:', error)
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
        token.portal = 'super-admin'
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
            'super_admin'
          )

          // Update token with latest session data
          token.id = validSession.userId
          token.email = validSession.user.email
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
        session.user.id = token.id as string
        session.user.role = token.role as string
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
      if (token?.sessionId) {
        try {
          const sessionService = getSessionService()
          await sessionService.revokeSession(
            token.sessionId as string,
            'super_admin',
            'user_logout'
          )
          console.log('[Auth] Session revoked on signout')
        } catch (error) {
          console.error('[Auth] Error revoking session:', error)
        }
      }
    }
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: '/login' },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours (matches session config)
  },
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)
