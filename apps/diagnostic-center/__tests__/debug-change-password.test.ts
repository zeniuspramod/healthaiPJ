import { describe, it, expect } from 'vitest'
import { POST } from '@/app/api/auth/change-password/route'

describe('Debug change-password route', () => {
    it('should show actual error', async () => {
        const req = new Request('http://localhost:3002/api/auth/change-password', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                currentPassword: 'oldPass123!',
                newPassword: 'newPass123!'
            })
        })

        const response = await POST(req)
        const body = await response.json()

        console.log('Status:', response.status)
        console.log('Body:', body)

        expect(response.status).toBeLessThan(600)
    })
})
