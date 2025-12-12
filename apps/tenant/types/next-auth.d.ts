import 'next-auth'
import 'next-auth/jwt'

declare module 'next-auth' {
  interface Session {
    user: {
      id: string
      email: string
      name: string
      role: string
      tenantId: string
      portal: string
    }
  }

  interface User {
    id: string
    email: string
    name: string
    role: string
    tenantId: string
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    email: string
    name: string
    role: string
    tenantId: string
    portal: string
  }
}
