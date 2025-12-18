import { ManagementClient } from '@healthai/database'

const globalForPrisma = globalThis as unknown as {
  prisma: ManagementClient | undefined
}

export const prisma =
  globalForPrisma.prisma ??
  new ManagementClient({
    log: process.env.NODE_ENV === 'development' ? ['query', 'error', 'warn'] : ['error'],
    datasources: {
      db: {
        url: process.env.MANAGEMENT_DATABASE_URL || process.env.DATABASE_URL
      }
    }
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
