'use client'

import { useState, useRef, useEffect } from 'react'
import { Button, Card, CardContent, ScrollArea, Badge } from '@healthai/ui'
import { Mic, MicOff, Loader2, Volume2 } from 'lucide-react'
import { useToast } from '@healthai/ui'

type VoiceMessage = {
    role: 'user' | 'agent'
    content: string
    timestamp: Date
}

export function VoiceTestPanel({ agent, tenantId }: { agent: any; tenantId: string }) {
    const [isRecording, setIsRecording] = useState(false)
    const [isConnecting, setIsConnecting] = useState(false)
    const [isConnected, setIsConnected] = useState(false)
    const [messages, setMessages] = useState<VoiceMessage[]>([])
    const [status, setStatus] = useState<string>('Ready')
    const [isSpeaking, setIsSpeaking] = useState(false)

    const wsRef = useRef<WebSocket | null>(null)
    const peerConnectionRef = useRef<RTCPeerConnection | null>(null)
    const dataChannelRef = useRef<RTCDataChannel | null>(null)
    const streamRef = useRef<MediaStream | null>(null)
    const remoteAudioRef = useRef<HTMLAudioElement | null>(null)

    const { toast } = useToast()

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            disconnect()
        }
    }, [])

    const connect = async () => {
        try {
            setIsConnecting(true)
            setStatus('Requesting microphone access...')

            // Get microphone access
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    sampleRate: 48000
                }
            })
            streamRef.current = stream

            setStatus('Connecting to voice server...')

            // Connect to voice test WebSocket to get WebRTC config
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
            const wsUrl = `${protocol}//${window.location.host}/api/voice/test?tenantId=${tenantId}&agentId=${agent.id}`
            console.log('[VoiceTest] Connecting to:', wsUrl)
            const ws = new WebSocket(wsUrl)

            ws.onopen = () => {
                console.log('[VoiceTest] WebSocket connected')
            }

            ws.onmessage = async (event) => {
                try {
                    const data = JSON.parse(event.data)
                    console.log('[VoiceTest] Received:', data.type)

                    if (data.type === 'use_webrtc') {
                        // Initialize WebRTC connection to Deepgram
                        console.log('[VoiceTest] Initializing WebRTC with Deepgram')
                        await initializeWebRTC(data.deepgramApiKey, data.agentConfig)
                    } else if (data.type === 'status') {
                        setStatus(data.message)
                    }
                } catch (e) {
                    console.error('[VoiceTest] Error parsing message:', e)
                }
            }

            ws.onerror = (error) => {
                console.error('[VoiceTest] WebSocket error:', error)
                toast({
                    title: 'Connection Error',
                    description: 'Failed to connect to voice server',
                    variant: 'destructive'
                })
                disconnect()
            }

            ws.onclose = () => {
                console.log('[VoiceTest] WebSocket closed')
                setIsConnected(false)
                setStatus('Disconnected')
            }

            wsRef.current = ws

        } catch (error) {
            console.error('[VoiceTest] Error connecting:', error)
            setIsConnecting(false)
            toast({
                title: 'Connection Failed',
                description: error instanceof Error ? error.message : 'Unknown error',
                variant: 'destructive'
            })
        }
    }

    const initializeWebRTC = async (apiKey: string, agentConfig: any) => {
        try {
            setStatus('Setting up WebRTC connection...')

            // Create peer connection
            const pc = new RTCPeerConnection({
                iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
            })
            peerConnectionRef.current = pc

            // Add local audio track
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => {
                    pc.addTrack(track, streamRef.current!)
                })
            }

            // Handle incoming audio
            pc.ontrack = (event) => {
                console.log('[VoiceTest] Received remote track')
                const remoteStream = event.streams[0]

                if (!remoteAudioRef.current) {
                    remoteAudioRef.current = new Audio()
                    remoteAudioRef.current.autoplay = true
                }
                remoteAudioRef.current.srcObject = remoteStream

                remoteAudioRef.current.onplay = () => {
                    console.log('[VoiceTest] Remote audio playing')
                    setIsSpeaking(true)
                }

                remoteAudioRef.current.onpause = () => {
                    setIsSpeaking(false)
                }
            }

            // Create data channel for control messages
            const dataChannel = pc.createDataChannel('control')
            dataChannelRef.current = dataChannel

            dataChannel.onopen = () => {
                console.log('[VoiceTest] Data channel opened')

                // Send Settings message
                const settings = {
                    type: 'Settings',
                    audio: {
                        input: {
                            encoding: 'opus',
                            sample_rate: 48000
                        },
                        output: {
                            encoding: 'opus',
                            sample_rate: 48000
                        }
                    },
                    agent: {
                        listen: {
                            provider: {
                                type: 'deepgram',
                                model: 'nova-2'
                            }
                        },
                        think: {
                            provider: {
                                type: 'open_ai',
                                model: 'gpt-4o-mini'
                            },
                            prompt: agentConfig.systemPrompt,
                            ...(agentConfig.tools && agentConfig.tools.length > 0 ? { functions: agentConfig.tools } : {})
                        },
                        speak: {
                            provider: {
                                type: 'deepgram',
                                model: agentConfig.voiceId
                            }
                        },
                        ...(agentConfig.greeting ? { greeting: agentConfig.greeting } : {})
                    }
                }

                console.log('[VoiceTest] Sending Settings via data channel')
                dataChannel.send(JSON.stringify(settings))

                setIsConnected(true)
                setIsConnecting(false)
                setStatus('Connected - Speak to interact')

                toast({
                    title: 'Connected',
                    description: 'WebRTC voice session started'
                })
            }

            dataChannel.onmessage = (event) => {
                try {
                    const msg = JSON.parse(event.data)
                    console.log('[VoiceTest] Data channel message:', msg.type)

                    if (msg.type === 'ConversationText') {
                        const voiceMsg: VoiceMessage = {
                            role: msg.role === 'user' ? 'user' : 'agent',
                            content: msg.content,
                            timestamp: new Date()
                        }
                        setMessages(prev => [...prev, voiceMsg])

                        if (msg.role === 'assistant') {
                            setIsSpeaking(true)
                        }
                    } else if (msg.type === 'AgentAudioDone') {
                        setIsSpeaking(false)
                        setStatus('Ready - Speak to interact')
                    } else if (msg.type === 'UserStartedSpeaking') {
                        setStatus('Listening...')
                    }
                } catch (e) {
                    console.error('[VoiceTest] Error parsing data channel message:', e)
                }
            }

            // Create offer
            const offer = await pc.createOffer()
            await pc.setLocalDescription(offer)

            // Send offer to Deepgram
            const response = await fetch('https://agent.deepgram.com/v1/agent/webrtc', {
                method: 'POST',
                headers: {
                    'Authorization': `Token ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    offer: {
                        type: offer.type,
                        sdp: offer.sdp
                    }
                })
            })

            if (!response.ok) {
                throw new Error(`Deepgram WebRTC setup failed: ${response.statusText}`)
            }

            const { answer } = await response.json()
            await pc.setRemoteDescription(new RTCSessionDescription(answer))

            console.log('[VoiceTest] WebRTC connection established')

        } catch (error) {
            console.error('[VoiceTest] WebRTC initialization error:', error)
            setIsConnecting(false)
            toast({
                title: 'WebRTC Failed',
                description: error instanceof Error ? error.message : 'Unknown error',
                variant: 'destructive'
            })
        }
    }

    const disconnect = () => {
        console.log('[VoiceTest] Disconnecting...')

        if (peerConnectionRef.current) {
            peerConnectionRef.current.close()
            peerConnectionRef.current = null
        }

        if (dataChannelRef.current) {
            dataChannelRef.current.close()
            dataChannelRef.current = null
        }

        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop())
            streamRef.current = null
        }

        if (remoteAudioRef.current) {
            remoteAudioRef.current.pause()
            remoteAudioRef.current.srcObject = null
            remoteAudioRef.current = null
        }

        if (wsRef.current) {
            wsRef.current.close()
            wsRef.current = null
        }

        setIsConnected(false)
        setIsRecording(false)
        setIsSpeaking(false)
        setStatus('Disconnected')
    }

    return (
        <div className="space-y-4">
            {/* Status Bar */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Badge variant={isConnected ? 'default' : 'secondary'}>
                                {isConnected ? '🟢 Connected' : '⚫ Disconnected'}
                            </Badge>
                            {isSpeaking && (
                                <Badge variant="outline" className="animate-pulse">
                                    <Volume2 className="h-3 w-3 mr-1" />
                                    Agent Speaking
                                </Badge>
                            )}
                        </div>
                        <div className="text-sm text-muted-foreground">{status}</div>
                    </div>
                </CardContent>
            </Card>

            {/* Controls */}
            <Card>
                <CardContent className="py-4">
                    <div className="flex gap-2">
                        {!isConnected ? (
                            <Button onClick={connect} disabled={isConnecting} className="flex-1">
                                {isConnecting ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Connecting...
                                    </>
                                ) : (
                                    'Start Voice Test'
                                )}
                            </Button>
                        ) : (
                            <Button onClick={disconnect} variant="destructive" className="flex-1">
                                End Session
                            </Button>
                        )}
                    </div>
                    <p className="text-xs text-muted-foreground mt-2 text-center">
                        {isConnected
                            ? 'Voice-activated - Just speak naturally'
                            : 'Click to start a voice conversation with the agent'}
                    </p>
                </CardContent>
            </Card>

            {/* Conversation History */}
            <Card>
                <CardContent className="p-4">
                    <h3 className="font-semibold mb-3">Conversation</h3>
                    <ScrollArea className="h-[400px] pr-4">
                        {messages.length === 0 ? (
                            <div className="text-center text-muted-foreground py-8">
                                No messages yet. Start speaking to begin the conversation.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {messages.map((msg, idx) => (
                                    <div
                                        key={idx}
                                        className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                                    >
                                        <div
                                            className={`max-w-[80%] rounded-lg px-4 py-2 ${msg.role === 'user'
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted'
                                                }`}
                                        >
                                            <div className="text-xs opacity-70 mb-1">
                                                {msg.role === 'user' ? 'You' : agent.name}
                                            </div>
                                            <div className="text-sm">{msg.content}</div>
                                            <div className="text-xs opacity-50 mt-1">
                                                {msg.timestamp.toLocaleTimeString()}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    )
}
