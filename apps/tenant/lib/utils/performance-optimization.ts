/**
 * Performance Optimization Utilities
 * Database query optimization, caching, and performance helpers
 */

import { getApplicationClient } from '@healthai/database'
import { trackDatabaseQuery } from '../middleware/performance-monitoring'

// ============================================
// TYPES
// ============================================

interface QueryOptions {
  requestId?: string
  timeout?: number
  cache?: boolean
  cacheTTL?: number
}

interface CacheEntry {
  data: any
  timestamp: number
  ttl: number
}

// ============================================
// QUERY CACHE
// ============================================

class QueryCache {
  private static cache: Map<string, CacheEntry> = new Map()
  private static defaultTTL = 5 * 60 * 1000 // 5 minutes

  /**
   * Get cached query result
   */
  static get(key: string): any | null {
    const entry = this.cache.get(key)
    if (!entry) return null

    // Check if cache entry is expired
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.data
  }

  /**
   * Set cache entry
   */
  static set(key: string, data: any, ttl: number = this.defaultTTL) {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    })
  }

  /**
   * Clear cache
   */
  static clear() {
    this.cache.clear()
  }

  /**
   * Get cache statistics
   */
  static getStats() {
    return {
      size: this.cache.size,
      entries: Array.from(this.cache.keys())
    }
  }
}

// ============================================
// OPTIMIZED DATABASE CLIENT
// ============================================

class OptimizedDatabaseClient {
  private tenantId: string
  private client: ReturnType<typeof getApplicationClient>

  constructor(tenantId?: string) {
    this.tenantId = tenantId || 'default'
    this.client = getApplicationClient(tenantId)
  }

  /**
   * Execute optimized query with performance tracking
   */
  async query<T>(
    queryFn: (client: ReturnType<typeof getApplicationClient>) => Promise<T>,
    options: QueryOptions = {}
  ): Promise<T> {
    const startTime = Date.now()
    const queryKey = this.generateQueryKey(queryFn.toString())

    try {
      // Check cache if enabled
      if (options.cache) {
        const cached = QueryCache.get(queryKey)
        if (cached) {
          return cached as T
        }
      }

      // Execute query with timeout
      const timeoutPromise = options.timeout 
        ? new Promise<never>((_, reject) => 
            setTimeout(() => reject(new Error('Query timeout')), options.timeout)
          )
        : null

      const queryPromise = queryFn(this.client)
      const result = timeoutPromise 
        ? await Promise.race([queryPromise, timeoutPromise])
        : await queryPromise

      const duration = Date.now() - startTime

      // Track performance
      if (options.requestId) {
        trackDatabaseQuery(options.requestId, queryFn.toString(), duration)
      }

      // Cache result if enabled
      if (options.cache && options.cacheTTL) {
        QueryCache.set(queryKey, result, options.cacheTTL)
      }

      // Log slow queries
      if (duration > 1000) {
        console.warn(`🐌 Slow Query (${duration}ms):`, {
          tenantId: this.tenantId,
          query: queryFn.toString().substring(0, 100),
          duration: `${duration}ms`
        })
      }

      return result
    } catch (error) {
      const duration = Date.now() - startTime
      
      // Track failed query
      if (options.requestId) {
        trackDatabaseQuery(options.requestId, `FAILED: ${queryFn.toString()}`, duration)
      }

      console.error('Database query failed:', {
        tenantId: this.tenantId,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: `${duration}ms`
      })

      throw error
    }
  }

  /**
   * Execute batch queries with optimization
   */
  async batchQuery<T>(
    queries: Array<(client: ReturnType<typeof getApplicationClient>) => Promise<T>>,
    options: QueryOptions = {}
  ): Promise<T[]> {
    const startTime = Date.now()

    try {
      // Execute queries in parallel
      const results = await Promise.all(
        queries.map(query => this.query(query, options))
      )

      const duration = Date.now() - startTime
      
      if (options.requestId) {
        trackDatabaseQuery(options.requestId, `BATCH(${queries.length})`, duration)
      }

      return results
    } catch (error) {
      console.error('Batch query failed:', {
        tenantId: this.tenantId,
        error: error instanceof Error ? error.message : 'Unknown error',
        queryCount: queries.length
      })
      throw error
    }
  }

  /**
   * Execute paginated query with optimization
   */
  async paginatedQuery<T>(
    queryFn: (client: ReturnType<typeof getApplicationClient>, skip: number, take: number) => Promise<T[]>,
    countFn: (client: ReturnType<typeof getApplicationClient>) => Promise<number>,
    page: number = 1,
    pageSize: number = 20,
    options: QueryOptions = {}
  ): Promise<{
    data: T[]
    pagination: {
      page: number
      pageSize: number
      total: number
      totalPages: number
      hasNext: boolean
      hasPrev: boolean
    }
  }> {
    const skip = (page - 1) * pageSize
    
    // Execute count and data queries in parallel
    const [data, total] = await this.batchQuery([
      (client) => queryFn(client, skip, pageSize),
      (client) => countFn(client)
    ], options)

    const totalPages = Math.ceil(total / pageSize)

    return {
      data,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      }
    }
  }

  /**
   * Generate cache key for query
   */
  private generateQueryKey(query: string): string {
    // Simple hash function for cache key
    let hash = 0
    for (let i = 0; i < query.length; i++) {
      const char = query.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash = hash & hash // Convert to 32-bit integer
    }
    return `${this.tenantId}_${hash}`
  }
}

// ============================================
// PERFORMANCE OPTIMIZATION HELPERS
// ============================================

/**
 * Debounce function for API calls
 */
export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    
    timeout = setTimeout(() => {
      func(...args)
    }, wait)
  }
}

/**
 * Throttle function for frequent operations
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): (...args: Parameters<T>) => void {
  let inThrottle = false
  
  return (...args: Parameters<T>) => {
    if (!inThrottle) {
      func(...args)
      inThrottle = true
      setTimeout(() => inThrottle = false, limit)
    }
  }
}

/**
 * Memoization for expensive computations
 */
export function memoize<T extends (...args: any[]) => any>(
  func: T,
  keyGenerator?: (...args: Parameters<T>) => string
): T {
  const cache = new Map<string, ReturnType<T>>()
  
  return ((...args: Parameters<T>) => {
    const key = keyGenerator ? keyGenerator(...args) : JSON.stringify(args)
    
    if (cache.has(key)) {
      return cache.get(key)!
    }
    
    const result = func(...args)
    cache.set(key, result)
    
    return result
  }) as T
}

/**
 * Retry mechanism for failed operations
 */
export async function retry<T>(
  operation: () => Promise<T>,
  maxAttempts: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: Error | null = null
  
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation()
    } catch (error) {
      lastError = error as Error
      
      if (attempt === maxAttempts) {
        break
      }
      
      // Exponential backoff
      const waitTime = delay * Math.pow(2, attempt - 1)
      await new Promise(resolve => setTimeout(resolve, waitTime))
    }
  }
  
  throw lastError
}

/**
 * Batch processor for bulk operations
 */
export class BatchProcessor<T, R> {
  private batch: T[] = []
  private batchSize: number
  private processor: (items: T[]) => Promise<R[]>
  private timeout: NodeJS.Timeout | null = null
  private flushDelay: number

  constructor(
    processor: (items: T[]) => Promise<R[]>,
    batchSize: number = 10,
    flushDelay: number = 1000
  ) {
    this.processor = processor
    this.batchSize = batchSize
    this.flushDelay = flushDelay
  }

  /**
   * Add item to batch
   */
  add(item: T): Promise<R> {
    return new Promise((resolve, reject) => {
      this.batch.push(item)
      
      // Store resolve/reject for this item
      ;(item as any).__resolve = resolve
      ;(item as any).__reject = reject
      
      // Auto-flush if batch is full
      if (this.batch.length >= this.batchSize) {
        this.flush()
      } else {
        // Schedule flush
        this.scheduleFlush()
      }
    })
  }

  /**
   * Flush current batch
   */
  async flush(): Promise<void> {
    if (this.batch.length === 0) return
    
    const currentBatch = this.batch.splice(0)
    
    if (this.timeout) {
      clearTimeout(this.timeout)
      this.timeout = null
    }
    
    try {
      const results = await this.processor(currentBatch)
      
      // Resolve all promises
      currentBatch.forEach((item, index) => {
        ;(item as any).__resolve(results[index])
      })
    } catch (error) {
      // Reject all promises
      currentBatch.forEach(item => {
        ;(item as any).__reject(error)
      })
    }
  }

  /**
   * Schedule automatic flush
   */
  private scheduleFlush(): void {
    if (this.timeout) return
    
    this.timeout = setTimeout(() => {
      this.flush()
    }, this.flushDelay)
  }
}

// ============================================
// EXPORTS
// ============================================

export { OptimizedDatabaseClient, QueryCache }
export default OptimizedDatabaseClient

// Convenience function
export function createOptimizedClient(tenantId?: string) {
  return new OptimizedDatabaseClient(tenantId)
}