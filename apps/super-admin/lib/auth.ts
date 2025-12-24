import NextAuth from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { prisma } from '@/lib/db'
import type { NextAuthConfig } from 'next-auth'

export const authConfig: NextAuthConfig = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null
        }

        // Check if it's a super admin login
        console.log(`[Auth] Attempting login for: ${credentials.email}`)

        try {
          const superAdmin = await prisma.superAdmin.findUnique({
            where: { email: credentials.email as string },
          })

          console.log(`[Auth] User lookup result: ${superAdmin ? 'Found' : 'Not Found'}`)

          if (!superAdmin) {
            console.log('[Auth] User not found returning null')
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

          return {
            id: superAdmin.id,
            email: superAdmin.email,
            name: `${superAdmin.firstName} ${superAdmin.lastName}`,
            role: superAdmin.role,
            portal: 'super-admin', // Portal-specific claim
          }
        } catch (error) {
          console.error('[Auth] Error in authorize:', error)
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
        token.portal = 'super-admin' // Portal-specific claim
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string
        session.user.role = token.role as string
        session.user.portal = token.portal as string
      }
      return session
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
  pages: { signIn: '/login' },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
}

export const { handlers, auth, signIn, signOut } = NextAuth(authConfig)
