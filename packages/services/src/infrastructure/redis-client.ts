/**
 * Redis Client Wrapper
 * Centralized Redis connection for session caching
 */

import Redis from 'ioredis'

let redisClient: Redis | null = null

export function getRedisClient(): Redis {
    if (!redisClient) {
        redisClient = new Redis({
            host: process.env.REDIS_HOST || 'localhost',
            port: parseInt(process.env.REDIS_PORT || '6379'),
            password: process.env.REDIS_PASSWORD,
            db: parseInt(process.env.REDIS_DB || '0'),
            retryStrategy: (times) => {
                const delay = Math.min(times * 50, 2000)
                return delay
            },
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            lazyConnect: false
        })

        redisClient.on('error', (err) => {
            console.error('Redis Client Error:', err)
        })

        redisClient.on('connect', () => {
            console.log('✅ Redis connected successfully')
        })

        redisClient.on('ready', () => {
            console.log('✅ Redis client ready')
        })
    }

    return redisClient
}

export async function disconnectRedis(): Promise<void> {
    if (redisClient) {
        await redisClient.quit()
        redisClient = null
    }
}

export async function testRedisConnection(): Promise<boolean> {
    try {
        const client = getRedisClient()
        await client.ping()
        return true
    } catch (error) {
        console.error('Redis connection test failed:', error)
        return false
    }
}
