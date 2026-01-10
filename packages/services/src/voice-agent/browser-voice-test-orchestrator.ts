import { WebSocket } from 'ws'
import { createClient, LiveClient } from '@deepgram/sdk'
import { ToolRegistry } from './tool-registry'

/**
 * Browser Voice Test Orchestrator
 * Connects browser directly to Deepgram for testing (no Twilio)
 */
export class BrowserVoiceTestOrchestrator {
    private deepgramConnection: WebSocket | null = null
    private browserWs: WebSocket
    private agentConfig: any
    private apiKey: string
    private toolRegistry: ToolRegistry | null

    constructor(
        browserWs: WebSocket,
        agentConfig: any,
        deepgramApiKey: string,
        toolRegistry: ToolRegistry | null = null
    ) {
        this.browserWs = browserWs
        this.agentConfig = agentConfig
        this.apiKey = deepgramApiKey
        this.toolRegistry = toolRegistry
    }

    async start() {
        console.log('[BrowserVoiceTest] Starting test session with WebRTC')

        try {
            // Notify browser to use WebRTC
            this.sendToBrowser({
                type: 'use_webrtc',
                message: 'Please use WebRTC for this session. Connect directly to Deepgram Voice Agent API using WebRTC.',
                deepgramApiKey: this.apiKey,
                agentConfig: {
                    systemPrompt: this.agentConfig.systemPrompt || `You are ${this.agentConfig.name}, a helpful assistant.`,
                    voiceId: this.agentConfig.voiceConfig?.voiceId || 'aura-asteria-en',
                    greeting: this.agentConfig.voiceConfig?.greeting,
                    tools: this.toolRegistry ? this.toolRegistry.getAllTools().map(tool => ({
                        name: tool.name,
                        description: tool.description,
                        parameters: tool.parameters
                    })) : []
                }
            })

            // Keep connection open for control messages
            this.browserWs.on('message', (data) => {
                try {
                    const msg = JSON.parse(data.toString())
                    console.log('[BrowserVoiceTest] Received from browser:', msg.type)

                    // Handle any control messages from browser if needed
                    if (msg.type === 'status') {
                        console.log('[BrowserVoiceTest] Browser status:', msg.message)
                    }
                } catch (e) {
                    console.error('[BrowserVoiceTest] Error parsing browser message:', e)
                }
            })

        } catch (error) {
            console.error('[BrowserVoiceTest] Error starting:', error)
            throw error
        }
    }

    private sendDeepgramConfig() {
        // Not needed for WebRTC - browser handles this directly
        console.log('[BrowserVoiceTest] Using WebRTC - no server-side Deepgram connection needed')
    }

    handleDeepgramMessage(data: any) {
        // Not needed for WebRTC
        console.log('[BrowserVoiceTest] Using WebRTC - no server-side message handling needed')
        try {
            // Check if it's binary (Audio)
            if (Buffer.isBuffer(data)) {
                // Deepgram sends audio as binary? No, usually agent API sends JSON wrapper or pure binary?
                // Agent API sends distinct messages.
                // Need to parse if string, handle buffer if audio.
                // Actually, Agent API default encoding is JSON unless configured otherwise.
                // But we configured output container: 'none' and encoding: 'linear16'.
                // Deepgram sends audio as binary message in this mode.

                // Forward Audio to Browser
                // console.log('[BrowserVoiceTest] Received Audio Chunk')
                this.sendToBrowser({
                    type: 'audio',
                    data: data.toString('base64')
                })
                return
            }

            const msgText = data.toString()
            const msg = JSON.parse(msgText)

            // console.log(`[BrowserVoiceTest] Received Message: ${msg.type}`)

            switch (msg.type) {
                case 'ConversationText':
                    console.log('[BrowserVoiceTest] Transcript:', msg.content)
                    this.sendToBrowser({
                        type: 'transcript',
                        role: msg.role || 'agent',
                        content: msg.content || '',
                        isFinal: true
                    })
                    break

                case 'UserStartedSpeaking':
                    console.log('[BrowserVoiceTest] User started speaking')
                    this.sendToBrowser({ type: 'status', message: 'Listening...' })
                    break

                case 'AgentThinking':
                    this.sendToBrowser({ type: 'status', message: 'Agent thinking...' })
                    break

                case 'FunctionCallRequest':
                    console.log(`[BrowserVoiceTest] Function Call: ${msg.function_name}`)
                    this.handleFunctionCall(msg)
                    break

                case 'Welcome':
                    console.log('[BrowserVoiceTest] Deepgram Welcome')
                    break

                case 'SettingsApplied':
                    console.log('[BrowserVoiceTest] Deepgram Settings Applied')
                    break

                case 'Error':
                    console.error('[BrowserVoiceTest] Deepgram Error:', msg)
                    break
            }

        } catch (e) {
            // If parse fails and it's not buffer...
            console.error('[BrowserVoiceTest] Error parsing message:', e)
        }
    }

    async handleFunctionCall(data: any) {
        if (!this.deepgramConnection || !this.toolRegistry) return

        const { function_name, function_call_id, arguments: argsJson } = data
        console.log(`[BrowserVoiceTest] Custom Function Call: ${function_name}, ID: ${function_call_id}`)

        this.sendToBrowser({
            type: 'status',
            message: `Executing ${function_name}...`
        })

        let result = ""
        try {
            // Parse arguments (Deepgram sends them as JSON string)
            const toolArgs = typeof argsJson === 'string' ? JSON.parse(argsJson) : argsJson

            // Handle control tools
            if (function_name === 'transferToAgent') {
                result = `[Simulation] Transferred to ${toolArgs.agent_slug}`
            } else {
                result = await this.toolRegistry.execute(function_name, toolArgs)
            }
        } catch (error: any) {
            console.error('[BrowserVoiceTest] Tool execution error:', error)
            result = JSON.stringify({ error: error.message })
        }

        console.log(`[BrowserVoiceTest] Tool result: ${result.substring(0, 100)}...`)

        // Send response back to Deepgram
        const responseMsg = {
            type: 'FunctionCallResponse',
            id: function_call_id,  // Spec says 'id', not 'function_call_id'
            name: function_name,   // Spec includes 'name'
            content: result        // Spec says 'content', not 'result' (assuming result is string)
        };

        if (this.deepgramConnection.readyState === WebSocket.OPEN) {
            this.deepgramConnection.send(JSON.stringify(responseMsg))
        }
    }

    handleBrowserMessage(message: any) {
        try {
            const data = JSON.parse(message.toString())

            if (data.event === 'media' && data.media?.payload) {
                // Browser sent audio - forward to Deepgram
                const audioBuffer = Buffer.from(data.media.payload, 'base64')

                if (this.deepgramConnection && this.deepgramConnection.readyState === WebSocket.OPEN) {
                    this.deepgramConnection.send(audioBuffer)
                }
            } else if (data.event === 'stop') {
                this.stop()
            }
        } catch (error) {
            console.error('[BrowserVoiceTest] Error handling browser message:', error)
        }
    }

    private sendToBrowser(data: any) {
        if (this.browserWs.readyState === WebSocket.OPEN) {
            this.browserWs.send(JSON.stringify(data))
        }
    }

    stop() {
        console.log('[BrowserVoiceTest] Stopping')

        if (this.deepgramConnection) {
            try {
                this.deepgramConnection.close()
            } catch (error) {
                console.error('[BrowserVoiceTest] Error stopping Deepgram connection:', error)
            }
            this.deepgramConnection = null
        }
    }
}

