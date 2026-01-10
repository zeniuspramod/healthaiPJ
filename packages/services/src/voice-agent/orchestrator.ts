import WebSocket from 'ws';
import { DeepgramAgentClient } from '@healthai/integrations/src/adapters/voice/deepgram-agent';
import { ToolRegistry } from './tool-registry';
// import { VoiceAgentConfig } from '@healthai/database'; // Import from generated client

export class VoiceAgentOrchestrator {
    private deepgramClient: DeepgramAgentClient;
    private toolRegistry: ToolRegistry;

    constructor(deepgramApiKey: string, toolRegistry: ToolRegistry) {
        this.deepgramClient = new DeepgramAgentClient({ apiKey: deepgramApiKey });
        this.toolRegistry = toolRegistry;
    }

    private isDeepgramReady = false;
    private audioQueue: Buffer[] = [];

    /**
     * Handles the WebSocket connection from Twilio and bridges it to Deepgram
     */
    public handleConnection(twilioWs: WebSocket, config: any) {
        console.log('[Orchestrator] New Twilio Connection initiated');

        // Connect to Deepgram Agent API
        const deepgramUrl = this.deepgramClient.getAgentUrl();
        // Deepgram Agent API requires 'token' and the key in subprotocols
        const deepgramWs = new WebSocket(deepgramUrl, ['token', this.deepgramClient.getApiKey()]);

        let streamSid: string | null = null;

        // Reset state
        this.isDeepgramReady = false;
        this.audioQueue = [];

        // Twilio -> Deepgram
        twilioWs.on('message', async (message: string) => {
            try {
                const msg = JSON.parse(message);
                switch (msg.event) {
                    case 'connected':
                        console.log('[Twilio] Connected:', msg);
                        break;
                    case 'start':
                        console.log('[Twilio] Stream Started:', msg);
                        streamSid = msg.start.streamSid;
                        // We DO NOT send config here anymore. We wait for Welcome.
                        break;
                    case 'media':
                        if (this.isDeepgramReady && deepgramWs.readyState === WebSocket.OPEN) {
                            const audioBuffer = Buffer.from(msg.media.payload, 'base64');
                            deepgramWs.send(audioBuffer);
                        } else {
                            // Buffer audio until SettingsApplied
                            this.audioQueue.push(Buffer.from(msg.media.payload, 'base64'));
                        }
                        break;
                    case 'stop':
                        console.log('[Twilio] Stream Stopped');
                        if (deepgramWs.readyState === WebSocket.OPEN) {
                            deepgramWs.close();
                        }
                        break;
                }
            } catch (e: any) {
                console.error('[Twilio] Error parsing message:', e);
            }
        });

        // Deepgram -> Twilio
        deepgramWs.on('open', () => {
            console.log('[Deepgram] WebSocket Open');
        });

        deepgramWs.on('message', (data: WebSocket.Data) => {
            this.handleDeepgramMessage(data, deepgramWs, twilioWs, streamSid, config);
        });

        deepgramWs.on('error', (error) => {
            console.error('[Deepgram] Error:', error);
        });

        deepgramWs.on('close', () => {
            console.log('[Deepgram] Disconnected');
            this.isDeepgramReady = false;
        });

        twilioWs.on('close', () => {
            console.log('[Twilio] Disconnected');
            if (deepgramWs.readyState === WebSocket.OPEN) {
                deepgramWs.close();
            }
        });
    }

    private sendDeepgramConfig(deepgramWs: WebSocket, config: any) {
        const tools = this.toolRegistry.getAllTools().map(tool => ({
            name: tool.name,
            description: tool.description,
            parameters: tool.parameters
        }));

        // Create VoiceCallConfig object for new signature
        const callConfig = {
            systemPrompt: config.systemPrompt,
            voiceId: config.voiceId,
            greeting: config.firstMessage,
            language: 'en',
            tools: tools
        };

        const settings = this.deepgramClient.createSettingsMessage(callConfig);

        // DEBUG: Log the exact message being sent
        console.log('[Deepgram] Settings Message:', JSON.stringify(settings, null, 2));

        deepgramWs.send(JSON.stringify(settings));
        console.log('[Deepgram] Sent Configuration (Waiting for SettingsApplied)');
    }

    private async handleDeepgramMessage(data: WebSocket.Data, deepgramWs: WebSocket, twilioWs: WebSocket, streamSid: string | null, config: any) {
        try {
            // Try to parse as JSON first (Deepgram sends control messages as Buffers)
            let msg: any = null;
            let isAudio = false;

            try {
                const text = data.toString();
                msg = JSON.parse(text);
                // Control messages always have 'type' field
                if (msg.type) {
                    console.log(`[Deepgram] Received Control Message: ${msg.type}`);
                } else {
                    isAudio = true;
                }
            } catch (e) {
                // Not JSON, must be audio
                isAudio = true;
            }

            // Handle Audio
            if (isAudio) {
                if (streamSid && twilioWs.readyState === WebSocket.OPEN) {
                    const payload = Buffer.isBuffer(data) ? data.toString('base64') : Buffer.from(data.toString()).toString('base64');
                    const mediaMessage = {
                        event: "media",
                        streamSid: streamSid,
                        media: {
                            payload: payload
                        }
                    };
                    twilioWs.send(JSON.stringify(mediaMessage));
                }
                return;
            }

            // Handle Control Messages
            switch (msg.type) {
                case 'Welcome':
                    console.log('[Deepgram] Received Welcome. Sending Settings...');
                    this.sendDeepgramConfig(deepgramWs, config);
                    break;
                case 'SettingsApplied':
                    console.log('[Deepgram] Settings Applied. Ready to stream.');
                    this.isDeepgramReady = true;
                    // Flush buffer
                    console.log(`[Deepgram] Flushing ${this.audioQueue.length} buffered audio chunks`);
                    while (this.audioQueue.length > 0) {
                        const chunk = this.audioQueue.shift();
                        if (chunk) deepgramWs.send(chunk);
                    }
                    break;
                case 'UserStartedSpeaking':
                    console.log('[Deepgram] User Started Speaking');
                    if (streamSid && twilioWs.readyState === WebSocket.OPEN) {
                        twilioWs.send(JSON.stringify({
                            event: 'clear',
                            streamSid: streamSid
                        }));
                    }
                    break;
                case 'FunctionCallRequest':
                    await this.handleFunctionCall(msg, deepgramWs);
                    break;
                case 'ConversationText':
                    console.log('[Deepgram] Transcript:', msg.role, msg.content);
                    break;
                case 'Error':
                    console.error('[Deepgram] Error Message:', JSON.stringify(msg, null, 2));
                    break;
                default:
                    console.log('[Deepgram] Unhandled message type:', msg.type);
                    break;
            }

        } catch (e) {
            console.error('[Deepgram] Error processing message:', e);
        }
    }

    private async handleFunctionCall(msg: any, deepgramWs: WebSocket) {
        const { function_name, function_call_id, arguments: args } = msg;
        console.log(`[Deepgram] Function Call Request: ${function_name}, ID: ${function_call_id}`);

        let result = "";
        try {
            result = await this.toolRegistry.execute(function_name, args);
        } catch (e: any) {
            result = JSON.stringify({ error: e.message });
        }

        const responseMsg = {
            type: 'FunctionCallResponse',
            function_call_id: function_call_id,
            output: result
        };
        deepgramWs.send(JSON.stringify(responseMsg));
        console.log(`[Deepgram] Sent Function Response for ${function_name}`);
    }
}
