"use client"

import { useEffect, useCallback, useState } from 'react'
import DailyIframe, { DailyCall } from '@daily-co/daily-js'
import { Button } from '@/components/ui/button'
import { Video, VideoOff, Mic, MicOff, Monitor, Phone, Loader2, AlertCircle } from 'lucide-react'
import { useSession } from 'next-auth/react'
import { IntegrationConfigService } from '@/lib/services/integration-config-service'

interface DailyVideoCallProps {
  roomUrl: string
  token?: string
  userName: string
  onLeave?: () => void
}

export function DailyVideoCall({ roomUrl, token, userName, onLeave }: DailyVideoCallProps) {
  const { data: session } = useSession()
  const [callObject, setCallObject] = useState<DailyCall | null>(null)
  const [isJoining, setIsJoining] = useState(true)
  const [isAudioMuted, setIsAudioMuted] = useState(false)
  const [isVideoOff, setIsVideoOff] = useState(false)
  const [isScreenSharing, setIsScreenSharing] = useState(false)
  const [participants, setParticipants] = useState<any[]>([])
  const [error, setError] = useState<string | null>(null)
  const [integrationConfig, setIntegrationConfig] = useState<any>(null)
  const [configLoading, setConfigLoading] = useState(true)

  // Load integration configuration
  useEffect(() => {
    const loadIntegrationConfig = async () => {
      if (!session?.user?.tenantId) return

      try {
        setConfigLoading(true)
        const config = await IntegrationConfigService.getIntegration(session.user.tenantId, 'daily')
        setIntegrationConfig(config)
        
        if (!config) {
          setError('Daily.co integration is not configured for your organization')
          return
        }
      } catch (err) {
        console.error('Failed to load Daily.co integration config:', err)
        setError('Failed to load video call configuration')
      } finally {
        setConfigLoading(false)
      }
    }

    loadIntegrationConfig()
  }, [session?.user?.tenantId])

  // Initialize Daily call (Strict Mode is disabled in next.config.mjs)
  useEffect(() => {
    if (configLoading || !integrationConfig) return

    console.log('[Daily.co] Creating call object')

    const daily = DailyIframe.createCallObject({
      audioSource: true,
      videoSource: true,
    })

    setCallObject(daily)

    return () => {
      console.log('[Daily.co] Cleaning up call object')
      daily.destroy().catch(console.error)
    }
  }, [configLoading, integrationConfig])

  // Join the call
  useEffect(() => {
    if (!callObject) return

    const joinCall = async () => {
      try {
        setIsJoining(true)
        console.log('[Daily.co] Joining call:', roomUrl)

        // Build join options - only include token if provided
        const joinOptions: any = {
          url: roomUrl,
          userName,
        }

        if (token) {
          joinOptions.token = token
        }

        await callObject.join(joinOptions)

        console.log('[Daily.co] Successfully joined call')
        setIsJoining(false)
      } catch (err: any) {
        console.error('[Daily.co] Failed to join call:', err)
        setError(err.message || 'Failed to join call')
        setIsJoining(false)
      }
    }

    joinCall()

    // Leave call on unmount
    return () => {
      if (callObject) {
        console.log('[Daily.co] Leaving call')
        callObject.leave().catch(console.error)
      }
    }
  }, [callObject, roomUrl, token, userName])

  // Set up event listeners
  useEffect(() => {
    if (!callObject) return

    const handleParticipantJoined = (event: any) => {
      console.log('[Daily.co] Participant joined:', event.participant.user_name)
      setParticipants((prev) => [...prev, event.participant])
    }

    const handleParticipantLeft = (event: any) => {
      console.log('[Daily.co] Participant left:', event.participant.user_name)
      setParticipants((prev) => prev.filter((p) => p.session_id !== event.participant.session_id))
    }

    const handleParticipantUpdated = (event: any) => {
      setParticipants((prev) =>
        prev.map((p) => (p.session_id === event.participant.session_id ? event.participant : p))
      )
    }

    const handleError = (event: any) => {
      console.error('[Daily.co] Call error:', event)
      setError(event.errorMsg || 'An error occurred')
    }

    callObject.on('participant-joined', handleParticipantJoined)
    callObject.on('participant-left', handleParticipantLeft)
    callObject.on('participant-updated', handleParticipantUpdated)
    callObject.on('error', handleError)

    return () => {
      callObject.off('participant-joined', handleParticipantJoined)
      callObject.off('participant-left', handleParticipantLeft)
      callObject.off('participant-updated', handleParticipantUpdated)
      callObject.off('error', handleError)
    }
  }, [callObject])

  const toggleAudio = useCallback(() => {
    if (!callObject) return
    callObject.setLocalAudio(!isAudioMuted)
    setIsAudioMuted(!isAudioMuted)
  }, [callObject, isAudioMuted])

  const toggleVideo = useCallback(() => {
    if (!callObject) return
    callObject.setLocalVideo(!isVideoOff)
    setIsVideoOff(!isVideoOff)
  }, [callObject, isVideoOff])

  const toggleScreenShare = useCallback(async () => {
    if (!callObject) return

    try {
      if (isScreenSharing) {
        await callObject.stopScreenShare()
      } else {
        await callObject.startScreenShare()
      }
      setIsScreenSharing(!isScreenSharing)
    } catch (err) {
      console.error('[Daily.co] Screen share error:', err)
    }
  }, [callObject, isScreenSharing])

  const leaveCall = useCallback(async () => {
    if (!callObject) return

    try {
      await callObject.leave()
      onLeave?.()
    } catch (err) {
      console.error('[Daily.co] Error leaving call:', err)
    }
  }, [callObject, onLeave])

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <div className="text-center">
          <h2 className="text-xl font-bold mb-2">Connection Error</h2>
          <p className="text-gray-400">{error}</p>
          <Button onClick={() => window.location.reload()} className="mt-4">
            Retry
          </Button>
        </div>
      </div>
    )
  }

  if (configLoading || isJoining) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 text-white">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4" />
          <p>{configLoading ? 'Loading configuration...' : 'Joining call...'}</p>
          {integrationConfig && IntegrationConfigService.isCacheStale(session?.user?.tenantId || '') && (
            <div className="mt-4 p-3 bg-yellow-900/50 border border-yellow-600 rounded text-sm">
              <div className="flex items-center gap-2 text-yellow-200">
                <AlertCircle className="h-4 w-4" />
                <span>Using cached integration settings. Some features may not reflect recent changes.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="relative h-full bg-gray-900">
      {/* Video container */}
      <div id="daily-video-container" className="h-full" />

      {/* Controls */}
      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-6">
        <div className="flex items-center justify-center gap-4">
          <Button
            size="lg"
            variant={isAudioMuted ? "destructive" : "secondary"}
            onClick={toggleAudio}
            className="rounded-full w-14 h-14"
          >
            {isAudioMuted ? <MicOff className="h-6 w-6" /> : <Mic className="h-6 w-6" />}
          </Button>

          <Button
            size="lg"
            variant={isVideoOff ? "destructive" : "secondary"}
            onClick={toggleVideo}
            className="rounded-full w-14 h-14"
          >
            {isVideoOff ? <VideoOff className="h-6 w-6" /> : <Video className="h-6 w-6" />}
          </Button>

          <Button
            size="lg"
            variant={isScreenSharing ? "default" : "secondary"}
            onClick={toggleScreenShare}
            className="rounded-full w-14 h-14"
          >
            <Monitor className="h-6 w-6" />
          </Button>

          <Button
            size="lg"
            variant="destructive"
            onClick={leaveCall}
            className="rounded-full w-14 h-14"
          >
            <Phone className="h-6 w-6 rotate-135" />
          </Button>
        </div>

        {/* Participants count */}
        <div className="text-center mt-4 text-white text-sm">
          {participants.length} participant{participants.length !== 1 ? 's' : ''} in call
        </div>
      </div>
    </div>
  )
}
