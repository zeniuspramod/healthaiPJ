import { managementDb } from '@healthai/database'
import bcrypt from 'bcryptjs'

async function main() {
    console.log('Checking for super admins...')
    const admins = await managementDb.superAdmin.findMany()

    if (admins.length === 0) {
        console.log('No super admins found. Creating default admin...')
        const hashedPassword = await bcrypt.hash('admin123', 10)
        await managementDb.superAdmin.create({
            data: {
                email: 'admin@healthai.com',
                password: hashedPassword,
                firstName: 'Super',
                lastName: 'Admin',
                role: 'super_admin',
                isActive: true
            }
        })
        console.log('Created admin@healthai.com / admin123')
    } else {
        console.log(`Found ${admins.length} super admins:`)
        admins.forEach(a => console.log(`- ${a.email}`))

        const targetEmail = 'superadmin@healthai.com'
        const targetAdmin = admins.find(a => a.email === targetEmail)

        if (targetAdmin) {
            console.log(`Resetting password for ${targetEmail} to "admin123"...`)
            const newPassword = await bcrypt.hash('admin123', 10)
            await managementDb.superAdmin.update({
                where: { email: targetEmail },
                data: { password: newPassword }
            })
            console.log('Password reset successful.')
        } else {
            console.log(`User ${targetEmail} not found. Skipped reset.`)
        }
    }
}

main()
    .catch((e) => {
        console.error(e)
        process.exit(1)
    })
