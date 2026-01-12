
import { ApplicationClient } from '@healthai/database'
import bcrypt from 'bcryptjs'
import dotenv from 'dotenv'
import path from 'path'

// Load environment from apps/tenant/.env
dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

// Fallback logic
if (!process.env.DATABASE_URL) {
    dotenv.config({ path: path.resolve(process.cwd(), '.env') })
}

async function main() {
    console.log('--- FIX USER PASSWORD SCRIPT ---')
    const prisma = new ApplicationClient({
        datasources: { db: { url: process.env.DATABASE_URL } }
    })

    const email = 'pramod.joshi@zeniusit.com'
    const newPassword = 'Login@123' // Default password for testing

    console.log(`Hashing password for: ${email}`)
    const hashedPassword = await bcrypt.hash(newPassword, 10)

    console.log(`Updating password in database: ${process.env.DATABASE_URL}`)
    try {
        const result = await prisma.user.update({
            where: { email },
            data: { password: hashedPassword }
        })
        console.log(`Password updated successfully! User ID: ${result.id}`)
        console.log(`You should now be able to login with: ${newPassword}`)
    } catch (e) {
        console.error('Failed to update password:', e)
    } finally {
        await prisma.$disconnect()
    }
}

main()
