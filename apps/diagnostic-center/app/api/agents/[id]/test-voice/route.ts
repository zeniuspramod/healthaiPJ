import { NextRequest } from 'next/server'
import { WebSocketServer, WebSocket } from 'ws'
import { AgentService, VoiceProviderService } from '@healthai/services'
import { createClient } from '@deepgram/sdk'

// This endpoint handles browser-based voice testing
// It connects the browser directly to the voice provider (Deepgram/OpenAI/etc)
// without going through Twilio

export async function GET(
    request: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    const { id: agentId } = await context.params

    // Get tenant ID from query params
    const tenantId = request.nextUrl.searchParams.get('tenantId')

    if (!tenantId) {
        return new Response('Missing tenantId', { status: 400 })
    }

    try {
        // Load agent
        const agent = await AgentService.getAgentById(tenantId, agentId)

        if (!agent) {
            return new Response('Agent not found', { status: 404 })
        }

        // Get voice provider for this agent
        const voiceProvider = await VoiceProviderService.getProviderForAgent(tenantId, agent)

        if (!voiceProvider) {
            return new Response('No voice provider configured', { status: 400 })
        }

        console.log(`[VoiceTest] Starting test session for agent: ${agent.name}`)
        console.log(`[VoiceTest] Provider: ${voiceProvider.config.provider}`)

        // For now, we'll implement Deepgram
        // TODO: Add OpenAI Realtime and Exotel support
        if (voiceProvider.config.provider !== 'deepgram') {
            return new Response('Only Deepgram is currently supported for voice testing', { status: 400 })
        }

        // Get Deepgram API key
        const apiKey = (voiceProvider as any).getApiKey()

        // Create Deepgram client
        const deepgram = createClient(apiKey)

        // Get voice config
        const voiceConfig = agent.voiceConfig as Record<string, any> || {}

        // Connect to Deepgram Agent API
        const dgConnection = deepgram.speak.live({
            model: 'aura-asteria-en', // Default model
            encoding: 'linear16',
            sample_rate: 24000
        })

        console.log('[VoiceTest] Deepgram connection established')

        // Handle Deepgram events
        dgConnection.on('open', () => {
            console.log('[VoiceTest] Deepgram connection opened')
        })

        dgConnection.on('close', () => {
            console.log('[VoiceTest] Deepgram connection closed')
        })

        dgConnection.on('error', (error) => {
            console.error('[VoiceTest] Deepgram error:', error)
        })

        // Return success response
        // The actual WebSocket upgrade happens in server.ts
        return new Response('WebSocket endpoint ready', {
            status: 200,
            headers: {
                'X-Agent-Id': agentId,
                'X-Tenant-Id': tenantId,
                'X-Provider': voiceProvider.config.provider
            }
        })

    } catch (error) {
        console.error('[VoiceTest] Error:', error)
        return new Response('Internal server error', { status: 500 })
    }
}
