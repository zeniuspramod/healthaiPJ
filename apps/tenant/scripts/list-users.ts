
import { ApplicationClient } from '@healthai/database'
import dotenv from 'dotenv'
import path from 'path'

// Load environment from apps/tenant/.env (relative to root where script is run)
dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

// If not running from root, fallback
if (!process.env.DATABASE_URL) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env') })
}
if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL not found in env')
    process.exit(1)
}

const prisma = new ApplicationClient({
    datasources: { db: { url: process.env.DATABASE_URL } }
})

async function main() {
    console.log(`Checking users in: ${process.env.DATABASE_URL}`)
    try {
        const users = await prisma.user.findMany({
            take: 5,
            select: { id: true, email: true, tenantId: true, role: true, isActive: true, password: true }
        })
        console.log('Users found:', users.length)
        users.forEach(u => {
            const pwdStatus = u.password ? `Hash Len: ${u.password.length}` : 'NO PASSWORD'
            console.log(`- ${u.email} (Tenant: ${u.tenantId}, Role: ${u.role}, Active: ${u.isActive}) [${pwdStatus}]`)
        })
    } catch (e) {
        console.error('Error fetching users:', e)
    }
}

main().finally(() => prisma.$disconnect())
