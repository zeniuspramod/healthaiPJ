// Quick Redis connection test
import { testRedisConnection } from './src/infrastructure/redis-client'

async function test() {
    console.log('Testing Redis connection...')
    const isConnected = await testRedisConnection()

    if (isConnected) {
        console.log('✅ Redis is working!')
    } else {
        console.log('❌ Redis connection failed')
    }

    process.exit(isConnected ? 0 : 1)
}

test()
