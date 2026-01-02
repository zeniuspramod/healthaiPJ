/**
 * Client-safe exports from @healthai/services
 * 
 * This file contains ONLY services that are safe to use in client components.
 * These services do not depend on Node.js modules OR server-only libraries (Prisma, etc.)
 * 
 * Usage:
 * import { ExportService } from '@healthai/services/client'
 */

// Utility Services (Client-Safe - Pure JavaScript)
export * from './shared/export-service'

// Note: Analytics services are NOT included here because they use Prisma (server-only)
// Note: CacheService is NOT included here because it's designed for server-side caching
// Note: DatabaseEncryptionService is NOT included here because encryption should be server-side

// If you need to use analytics data in a client component:
// 1. Fetch data from an API route (server-side)
// 2. Use the data in your client component
// 3. Use ExportService to export the data client-side
