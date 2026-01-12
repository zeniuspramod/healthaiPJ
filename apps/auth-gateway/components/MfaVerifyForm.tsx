import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button, Input, Label } from '@healthai/ui'
import { ShieldCheck, Loader2 } from 'lucide-react'

// Schema
const mfaSchema = z.object({
    token: z.string().length(6, 'Authentication code must be 6 digits').regex(/^\d+$/, 'Must be numbers only')
})

type MfaFormData = z.infer<typeof mfaSchema>

interface MfaVerifyFormProps {
    identityId: string
    maskedPhone: string | null
    mfaMethod: string
    onVerifySuccess: (redirectUrl: string) => void
    onCancel: () => void
}

export function MfaVerifyForm({ identityId, maskedPhone, mfaMethod, onVerifySuccess, onCancel }: MfaVerifyFormProps) {
    const [loading, setLoading] = useState(false)
    const [apiError, setApiError] = useState('')

    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm<MfaFormData>({
        resolver: zodResolver(mfaSchema),
        defaultValues: {
            token: ''
        }
    })

    const onSubmit = async (data: MfaFormData) => {
        setLoading(true)
        setApiError('')

        try {
            const response = await fetch('/api/auth/mfa/verify', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ identityId, token: data.token }),
            })

            const result = await response.json()

            if (result.success) {
                onVerifySuccess(result.redirectUrl)
            } else {
                setApiError(result.error || 'MFA verification failed')
                setLoading(false)
            }
        } catch (err) {
            setApiError('An error occurred during verification.')
            setLoading(false)
        }
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-[#FF6B35]/10 mb-4">
                    <ShieldCheck className="w-6 h-6 text-[#FF6B35]" />
                </div>
                <h3 className="text-xl font-bold text-white">Two-Factor Authentication</h3>
                <p className="text-white/60 mt-1">
                    {mfaMethod === 'sms'
                        ? `Enter the code sent to ${maskedPhone}`
                        : 'Enter the code from your authenticator app'}
                </p>
            </div>

            {apiError && (
                <div className="bg-red-500/10 border border-red-500/50 text-red-200 px-4 py-3 rounded-lg flex text-sm">
                    {apiError}
                </div>
            )}

            <div className="space-y-2">
                <Label htmlFor="token" className="text-white">Authentication Code</Label>
                <Input
                    id="token"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="000000"
                    className={`bg-white/5 border-white/10 text-white placeholder:text-white/40 text-center text-2xl tracking-[0.5em] h-14 focus:border-[#FF6B35] focus:ring-[#FF6B35] ${errors.token ? 'border-red-500 ring-red-500' : ''}`}
                    {...register('token')}
                />
                {errors.token && (
                    <p className="text-sm text-red-400 mt-1">{errors.token.message}</p>
                )}
            </div>

            <Button
                type="submit"
                disabled={loading}
                className="w-full bg-[#FF6B35] hover:bg-[#FF6B35]/90 text-white font-bold h-12 text-lg"
            >
                {loading ? (
                    <>
                        <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                        Verifying...
                    </>
                ) : (
                    'Verify Identity'
                )}
            </Button>

            <button
                type="button"
                onClick={onCancel}
                className="w-full text-white/50 hover:text-white text-sm mt-4"
            >
                Start Over
            </button>
        </form>
    )
}
