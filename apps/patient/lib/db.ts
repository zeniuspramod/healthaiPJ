/**
 * Database Client for Patient Portal
 * Provides a singleton Prisma client instance for the Tenant-Patient Shared Database
 */

import { PrismaClient } from '@healthai/database'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const db = globalForPrisma.prisma ?? new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
})

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db

export default db

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prisma = db
}

export default db