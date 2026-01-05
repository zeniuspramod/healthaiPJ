
/**
 * Script to Enable MFA for a specific user.
 * Usage: npx ts-node scripts/enable-mfa.ts <email>
 */
import { managementDb } from '@healthai/database'
import { authenticator } from 'otplib'
import QRCode from 'qrcode'

async function enableMfa() {
    const email = process.argv[2]
    if (!email) {
        console.error('Usage: npx ts-node scripts/enable-mfa.ts <email>')
        process.exit(1)
    }

    console.log(`Enabling MFA for ${email}...`)

    const identity = await managementDb.authIdentity.findUnique({
        where: { email }
    })

    if (!identity) {
        console.error('Identity not found!')
        process.exit(1)
    }

    const secret = authenticator.generateSecret()
    const otpauth = authenticator.keyuri(email, 'HealthAI', secret)
    const qrCodeUrl = await QRCode.toDataURL(otpauth)

    await managementDb.authIdentity.update({
        where: { email },
        data: {
            mfaEnabled: true,
            mfaSecret: secret,
            mfaMethod: 'app'
        }
    })

    console.log('---------------------------------------------------')
    console.log('MFA ENABLED SUCCESSFULLY')
    console.log('---------------------------------------------------')
    console.log(`Secret: ${secret}`)
    console.log(`QR Code (Data URL): ${qrCodeUrl.substring(0, 50)}...`)
    console.log('---------------------------------------------------')
    console.log('You can use this Secret in Google Authenticator manually.')

    process.exit(0)
}

enableMfa().catch(console.error)
