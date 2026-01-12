
import { ApplicationClient } from '@healthai/database'
import { getSessionService, initializeSessionService } from '@healthai/services'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import path from 'path'

// Load environment from apps/tenant/.env
dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

// Fallback
if (!process.env.DATABASE_URL) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env') })
}
if (!process.env.MANAGEMENT_DATABASE_URL) {
    // If management url is missing, default to db url (likely shared local)
    process.env.MANAGEMENT_DATABASE_URL = process.env.DATABASE_URL
}

// Initialize Session Service (Registers Adapters)
initializeSessionService()

async function main() {
    console.log('--- SIMULATE LOGIN FLOW ---')

    // 1. DB Client
    console.log('Connecting to App DB:', process.env.DATABASE_URL)
    const prisma = new ApplicationClient({
        datasources: { db: { url: process.env.DATABASE_URL } }
    })

    const email = 'pramod.joshi@zeniusit.com'
    const password = 'Login@123'

    try {
        // 2. Find User
        console.log(`Finding user: ${email}`)
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) {
            console.error('User not found!')
            return
        }
        console.log(`User found: ${user.id} (Tenant: ${user.tenantId})`)

        // 3. Verify Password
        console.log('Verifying password...')
        const valid = await bcrypt.compare(password, user.password)
        if (!valid) {
            console.error('Password INVALID!')

            // Check if it's the placeholder
            if (user.password === 'placeholder_legacy_pwd') {
                console.error('User still has placeholder password. Reset script failed or not run?')
            }
            return
        }
        console.log('Password VALID.')

        // 4. Create Session
        console.log('Creating Session via SessionService...')
        const sessionService = getSessionService()

        // Assume default 'hospital' type for localhost (matches auth.ts logic)
        const tenantType = 'hospital'
        console.log(`Using Tenant Type: ${tenantType}`)

        try {
            const session = await sessionService.createSession({
                portal: 'tenant',
                userId: user.id,
                tenantId: user.tenantId,
                tenantType: tenantType, // Testing my fix
                ipAddress: '127.0.0.1',
                userAgent: 'SimulateScript/1.0'
            })
            console.log('✅ Session Created Successfully!')
            console.log('Session ID:', session.id)
            console.log('Token:', session.sessionToken)
        } catch (err: any) {
            console.error('❌ Session Creation FAILED:', err)
            if (err.code === 'P2003') {
                console.error('Error P2003: Foreign Key Constraint Failed. This means it tried to insert into the wrong DB (Diagnostic vs App).')
            }
        }

    } catch (e) {
        console.error('Unexpected error:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
