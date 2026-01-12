
import dotenv from 'dotenv'
import path from 'path'

// Load .env
const result = dotenv.config({ path: path.resolve(process.cwd(), 'apps/tenant/.env') })

if (result.error) {
    console.error('Error loading .env:', result.error)
}

console.log('--- ENV CHECK ---')
console.log('NEXTAUTH_URL:', process.env.NEXTAUTH_URL)
console.log('PORT:', process.env.PORT || 'Not Set (Default 3000)')
console.log('NEXTAUTH_SECRET Length:', process.env.NEXTAUTH_SECRET?.length)

if (!process.env.NEXTAUTH_SECRET) {
    console.error('❌ NEXTAUTH_SECRET is MISSING!')
} else {
    console.log('✅ NEXTAUTH_SECRET is set.')
}
