
import { ApplicationClient } from '@healthai/database'
import dotenv from 'dotenv'
import path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

if (!process.env.DATABASE_URL) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env') })
}

async function main() {
    console.log('--- VERIFY USER SESSION ---')
    const prisma = new ApplicationClient({
        datasources: { db: { url: process.env.DATABASE_URL } }
    })

    const email = 'pramod.joshi@zeniusit.com'

    try {
        const user = await prisma.user.findUnique({ where: { email } })
        if (!user) {
            console.log('User not found')
            return
        }

        console.log(`User: ${user.id}`)

        // Count sessions
        const sessions = await prisma.userSession.findMany({
            where: { userId: user.id },
            orderBy: { createdAt: 'desc' },
            take: 5
        })

        console.log(`Found ${sessions.length} sessions in Application DB.`)

        sessions.forEach(s => {
            console.log(`- Token: ${s.sessionToken.substring(0, 10)}... | Expires: ${s.expiresAt} | Created: ${s.createdAt}`)
        })

        if (sessions.length > 0) {
            console.log('✅ LOGIN SUCCESSFUL (Database side).')
            console.log('If you cannot see the dashboard, it is a Browser Cookie/Redirect issue.')
        } else {
            console.log('❌ NO SESSIONS FOUND. Login is failing before/during DB creation.')
            console.log('This suggests P2003 or Auth Logic error persists.')
        }

    } catch (e) {
        console.error(e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
