
import NextAuth, { DefaultSession } from "next-auth"

declare module "next-auth" {
    /**
     * Returned by `useSession`, `getSession` and received as a prop on the `SessionProvider` React Context
     */
    interface Session {
        user: {
            id: string
            firstName: string
            lastName: string
            role: string
            tenantId: string
            subdomain: string
            tenantType?: string
            tenantName?: string
            portal: string
            licenses?: string[]
        } & DefaultSession["user"]
    }

    interface User {
        id: string
        firstName: string
        lastName: string
        role: string
        tenantId: string
        subdomain: string
        tenantType?: string
        tenantName?: string
        portal: string
        licenses?: string[]
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string
        firstName: string
        lastName: string
        role: string
        tenantId: string
        subdomain: string
        tenantType?: string
        tenantName?: string
        portal: string
        licenses?: string[]
    }
}
