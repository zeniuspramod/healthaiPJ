'use client'

import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Loader2, Video, VideoOff, AlertCircle, Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useLicenseValidation } from '@/lib/hooks/use-license-validation'

interface VideoRoomProps {
    appointmentId: string
    accessToken?: string
    onLeave?: () => void
}

declare global {
    interface Window {
        JitsiMeetExternalAPI: any
    }
}

export function VideoRoom({ appointmentId, accessToken, onLeave }: VideoRoomProps) {
    const jitsiContainer = useRef<HTMLDivElement>(null)
    const [api, setApi] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [joined, setJoined] = useState(false)
    const [meetingInfo, setMeetingInfo] = useState<any>(null)
    
    // License validation for telehealth feature
    const { hasFeature: hasTelehealth, isLoading: licenseLoading, error: licenseError, warningMessage } = useLicenseValidation('telehealth')

    useEffect(() => {
        loadJitsiScript()

        return () => {
            if (api) {
                api.dispose()
            }
        }
    }, [])

    const loadJitsiScript = () => {
        // Check if script already loaded
        if (window.JitsiMeetExternalAPI) {
            initializeJitsi()
            return
        }

        // Load Jitsi script
        const script = document.createElement('script')
        script.src = 'https://meet.jit.si/external_api.js'
        script.async = true
        script.onload = () => initializeJitsi()
        script.onerror = () => {
            setError('Failed to load video conferencing library')
            setLoading(false)
        }
        document.body.appendChild(script)
    }

    const initializeJitsi = async () => {
        try {
            setLoading(true)

            // Get meeting info from API
            const url = new URL(`/api/telehealth/${appointmentId}/join-info`, window.location.origin)
            if (accessToken) {
                url.searchParams.set('token', accessToken)
            }
            const response = await fetch(url.toString())

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
                const errorMessage = errorData.details || errorData.error || 'Failed to get meeting information'
                console.error('API Error Response:', errorData)
                throw new Error(errorMessage)
            }

            const data = await response.json()
            setMeetingInfo(data)

            if (!jitsiContainer.current) {
                throw new Error('Video container not ready')
            }

            // Initialize Jitsi Meet
            const jitsiAPI = new window.JitsiMeetExternalAPI('meet.jit.si', {
                roomName: data.meetingId,
                parentNode: jitsiContainer.current,
                userInfo: {
                    displayName: data.displayName,
                    email: data.appointment?.patientEmail || '',
                },
                configOverwrite: {
                    startWithAudioMuted: false,
                    startWithVideoMuted: false,
                    prejoinPageEnabled: true, // Shows device check before joining
                    disableDeepLinking: true,
                    enableWelcomePage: false,
                    enableClosePage: false,
                },
                interfaceConfigOverwrite: {
                    SHOW_JITSI_WATERMARK: false,
                    SHOW_WATERMARK_FOR_GUESTS: false,
                    SHOW_BRAND_WATERMARK: false,
                    TOOLBAR_BUTTONS: [
                        'microphone',
                        'camera',
                        'desktop',
                        'fullscreen',
                        'fodeviceselection',
                        'hangup',
                        'chat',
                        'settings',
                        'videoquality',
                        'filmstrip',
                        'tileview',
                    ],
                    DEFAULT_BACKGROUND: '#1E3A5F',
                },
            })

            // Event listeners
            jitsiAPI.addEventListener('videoConferenceJoined', async () => {
                console.log('✅ Joined video conference')
                setLoading(false)
                setJoined(true)
                toast.success('Connected to video call')

                // Mark session as started
                try {
                    await fetch(`/api/telehealth/${appointmentId}/start`, {
                        method: 'POST',
                    })
                } catch (err) {
                    console.error('Failed to mark session as started:', err)
                }
            })

            jitsiAPI.addEventListener('videoConferenceLeft', async () => {
                console.log('👋 Left video conference')
                setJoined(false)

                // Mark session as ended
                try {
                    await fetch(`/api/telehealth/${appointmentId}/end`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            duration: Math.floor((Date.now() - new Date().getTime()) / 60000),
                        }),
                    })
                } catch (err) {
                    console.error('Failed to mark session as ended:', err)
                }

                if (onLeave) {
                    onLeave()
                }
            })

            jitsiAPI.addEventListener('readyToClose', () => {
                console.log('🚪 Ready to close')
                jitsiAPI.dispose()
                if (onLeave) {
                    onLeave()
                }
            })

            jitsiAPI.addEventListener('participantJoined', (participant: any) => {
                console.log('👤 Participant joined:', participant.displayName)
                toast.success(`${participant.displayName} joined the call`)
            })

            jitsiAPI.addEventListener('participantLeft', (participant: any) => {
                console.log('👤 Participant left:', participant.displayName)
                toast.info(`${participant.displayName} left the call`)
            })

            setApi(jitsiAPI)
        } catch (err: any) {
            console.error('❌ Error initializing Jitsi:', err)
            setError(err.message || 'Failed to initialize video room')
            setLoading(false)
            toast.error(err.message || 'Failed to start video call')
        }
    }

    const handleEndCall = () => {
        if (api) {
            api.executeCommand('hangup')
        }
    }

    // Show license error if telehealth feature is not available
    if (licenseError || (!licenseLoading && !hasTelehealth)) {
        return (
            <Card className="w-full h-screen flex items-center justify-center bg-background">
                <CardContent className="text-center max-w-md">
                    <div className="bg-destructive/10 p-4 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
                        <Lock className="h-10 w-10 text-destructive" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Telehealth Not Available</h3>
                    <p className="text-muted-foreground mb-6">
                        {licenseError || 'Your current subscription does not include telehealth features. Please contact your administrator to upgrade your plan.'}
                    </p>
                    <Button onClick={onLeave} variant="outline">
                        Go Back
                    </Button>
                </CardContent>
            </Card>
        )
    }

    if (error) {
        return (
            <Card className="w-full h-screen flex items-center justify-center bg-background">
                <CardContent className="text-center max-w-md">
                    <div className="bg-destructive/10 p-4 rounded-full w-20 h-20 mx-auto mb-6 flex items-center justify-center">
                        <VideoOff className="h-10 w-10 text-destructive" />
                    </div>
                    <h3 className="text-xl font-semibold mb-2">Unable to Start Video Call</h3>
                    <p className="text-muted-foreground mb-6">{error}</p>
                    <div className="flex gap-3 justify-center">
                        <Button onClick={() => window.location.reload()} variant="default">
                            Try Again
                        </Button>
                        <Button onClick={onLeave} variant="outline">
                            Go Back
                        </Button>
                    </div>
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="relative w-full h-screen bg-black">
            {/* License warning banner */}
            {warningMessage && (
                <div className="absolute top-0 left-0 right-0 z-30 bg-yellow-500 text-black px-4 py-2 text-sm">
                    <div className="flex items-center gap-2">
                        <AlertCircle className="h-4 w-4" />
                        <span>{warningMessage}</span>
                    </div>
                </div>
            )}
            
            {(loading || licenseLoading) && (
                <div className="absolute inset-0 flex items-center justify-center bg-background z-10">
                    <div className="text-center max-w-md px-4">
                        <Loader2 className="h-16 w-16 animate-spin text-primary mx-auto mb-6" />
                        <h3 className="text-xl font-semibold mb-2">
                            {licenseLoading ? 'Validating License...' : 'Connecting to Video Room'}
                        </h3>
                        <p className="text-muted-foreground mb-4">
                            {licenseLoading 
                                ? 'Checking telehealth permissions...'
                                : 'Please allow camera and microphone access when prompted'
                            }
                        </p>
                        {meetingInfo && (
                            <div className="bg-muted p-4 rounded-lg text-sm text-left">
                                <p className="font-semibold mb-2">Appointment Details:</p>
                                <p className="text-muted-foreground">
                                    {meetingInfo.appointment?.reason}
                                </p>
                                <p className="text-muted-foreground mt-1">
                                    with {meetingInfo.appointment?.doctorName}
                                </p>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Jitsi container */}
            <div ref={jitsiContainer} className="w-full h-full" />

            {/* Info banner when joined */}
            {joined && (
                <div className="absolute top-4 left-1/2 transform -translate-x-1/2 z-20">
                    <div className="bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2">
                        <Video className="h-4 w-4" />
                        <span className="text-sm font-medium">Connected</span>
                    </div>
                </div>
            )}
        </div>
    )
}
