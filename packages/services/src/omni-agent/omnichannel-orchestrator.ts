import WebSocket from 'ws';
import { DeepgramVoiceProvider } from '@healthai/integrations/src/adapters/voice/deepgram-provider';
import { ToolRegistry } from '../voice-agent/tool-registry';
import { AgentService } from './agent-service';

/**
 * OmniChannel Orchestrator
 * Handles multi-agent conversations with real Deepgram integration
 * Supports agent handoffs, conversation tracking, and tool calling
 */
export class OmniChannelOrchestrator {
    private deepgramClient: DeepgramVoiceProvider;
    private toolRegistry: ToolRegistry;
    private tenantId: string;

    // Conversation state
    private currentAgent: any;
    private agentPath: string[] = [];
    private conversationHistory: any[] = [];
    private handoffCount: number = 0;

    // Deepgram state
    private isDeepgramReady = false;
    private audioQueue: Buffer[] = [];

    constructor(
        deepgramApiKey: string,
        toolRegistry: ToolRegistry,
        tenantId: string,
        initialAgent: any
    ) {
        this.deepgramClient = new DeepgramVoiceProvider({ provider: 'deepgram', apiKey: deepgramApiKey });
        this.toolRegistry = toolRegistry;
        this.tenantId = tenantId;
        this.currentAgent = initialAgent;
        this.agentPath = [initialAgent.id];
    }

    /**
     * Handles the WebSocket connection from Twilio and bridges it to Deepgram
     */
    public handleConnection(twilioWs: WebSocket, config: any) {
        console.log('[OmniOrchestrator] New Twilio Connection initiated');

        // Connect to Deepgram Agent API
        const deepgramUrl = this.deepgramClient.getAgentUrl();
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
            console.error('[Deepgram] WebSocket Error:', error);
            console.error('[Deepgram] Error details:', JSON.stringify(error, null, 2));
        });

        deepgramWs.on('close', (code, reason) => {
            console.log('[Deepgram] Disconnected - Code:', code, 'Reason:', reason.toString());
            console.log('[Deepgram] Connection was ready:', this.isDeepgramReady);
            this.isDeepgramReady = false;
        });

        twilioWs.on('close', () => {
            console.log('[Twilio] Disconnected');
            if (deepgramWs.readyState === WebSocket.OPEN) {
                deepgramWs.close();
            }
        });
    }

    /**
     * Send Deepgram configuration for current agent
     */
    private sendDeepgramConfig(deepgramWs: WebSocket, config: any) {
        let tools = this.toolRegistry.getAllTools().map((t: any) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters
        }));

        // Inject Control Tools based on Agent Type
        if (this.currentAgent.agentType === 'master' || this.currentAgent.isRouter) {
            // Get valid handoff targets
            const handoffTargets = this.currentAgent.handoffs?.map((h: any) => ({
                slug: h.toAgent.slug,
                name: h.toAgent.name
            })) || [];

            const validSlugs = handoffTargets.map((h: any) => h.slug);
            const description = handoffTargets.length > 0
                ? `Transfer the call to a specialized agent. Available agents: ${handoffTargets.map((h: any) => `${h.name} (${h.slug})`).join(', ')}`
                : 'Transfer the call to a specialized agent.';

            tools.push({
                name: 'transferToAgent',
                description: description,
                parameters: {
                    type: 'object',
                    properties: {
                        agent_slug: {
                            type: 'string',
                            enum: validSlugs.length > 0 ? validSlugs : undefined,
                            description: 'The slug of the agent to transfer to'
                        }
                    },
                    required: ['agent_slug']
                }
            });
        } else if (this.currentAgent.agentType === 'specialized') {
            tools.push({
                name: 'transferToMaster',
                description: 'Transfer the call back to the main menu (master agent).',
                parameters: {
                    type: 'object',
                    properties: {},
                    required: []
                }
            });
        }

        // Get voice config from current agent
        const voiceConfig = this.currentAgent.voiceConfig as Record<string, any> || {};

        // Create VoiceCallConfig object for new signature
        const callConfig = {
            systemPrompt: this.currentAgent.systemPrompt,
            voiceId: voiceConfig.voiceId || config.voiceId || 'aura-asteria-en',
            greeting: voiceConfig.greeting || config.firstMessage,
            language: 'en',
            tools: tools as any // Bypass strict array type check if incompatible
        };

        const settings = this.deepgramClient.createSettingsMessage(callConfig);

        // DEBUG: Log the exact message being sent
        console.log('[OmniOrchestrator] Settings for agent:', this.currentAgent.name);
        console.log('[OmniOrchestrator] Tools Count:', tools.length);
        console.log('[OmniOrchestrator] Greeting:', callConfig.greeting);

        deepgramWs.send(JSON.stringify(settings));
        console.log('[Deepgram] Sent Configuration (Waiting for SettingsApplied)');
    }

    /**
    * Handle incoming messages from Deepgram
    */
    private async handleDeepgramMessage(data: any, deepgramWs: WebSocket, twilioWs: WebSocket, streamSid: string | null, config: any) {
        console.log('[Deepgram] RAW Message received, type:', typeof data, 'isBuffer:', Buffer.isBuffer(data));
        try {
            let msg: any;

            // Handle Buffer data - could be JSON (control messages) or binary (audio)
            if (Buffer.isBuffer(data)) {
                try {
                    // Try to parse as JSON first (control messages come as UTF-8 encoded Buffers)
                    const text = data.toString('utf-8');
                    msg = JSON.parse(text);
                    console.log('[Deepgram] Parsed Buffer as JSON control message');
                } catch {
                    // Not JSON - must be binary audio
                    console.log('[Deepgram] Buffer is binary audio, forwarding to Twilio');
                    const audioPayload = data.toString('base64');
                    if (twilioWs.readyState === WebSocket.OPEN && streamSid) {
                        twilioWs.send(JSON.stringify({
                            event: 'media',
                            streamSid: streamSid,
                            media: { payload: audioPayload }
                        }));
                    }
                    return;
                }
            } else if (typeof data === 'string') {
                msg = JSON.parse(data);
            } else {
                msg = data;
            }

            if (!msg || !msg.type) return;

            console.log('[Deepgram] Received Control Message:', msg.type);

            switch (msg.type) {
                case 'Welcome':
                    console.log('[Deepgram] Received Welcome. Sending Settings...');
                    this.sendDeepgramConfig(deepgramWs, config);
                    break;

                case 'SettingsApplied':
                    console.log('[Deepgram] Settings Applied. Ready for audio.');
                    this.isDeepgramReady = true;

                    // Replay buffered audio
                    console.log('[Deepgram] Replaying ' + this.audioQueue.length + ' buffered audio packets');
                    for (const audioBuffer of this.audioQueue) {
                        if (deepgramWs.readyState === WebSocket.OPEN) {
                            deepgramWs.send(audioBuffer);
                        }
                    }
                    this.audioQueue = [];
                    break;

                case 'ConversationText':
                    const role = msg.role || 'unknown';
                    const content = msg.content || '';
                    console.log(`[Deepgram] Transcript: ${role}: ${content} `);

                    // Track conversation
                    this.conversationHistory.push({ role, content, timestamp: new Date() });

                    // Check for handoff if this is user message
                    if (role === 'user') {
                        await this.checkForHandoff(content, deepgramWs, config);
                    }
                    break;

                case 'FunctionCallRequest':
                    console.log('[Deepgram] Function Call Request payload:', JSON.stringify(msg, null, 2));
                    // Check complex structure before simple structure
                    if (msg.functions || msg.tool_calls) {
                        console.log('[Deepgram] Processing parallel/array function calls');
                    } else {
                        console.log(`[Deepgram] Function Call Request: ${msg.function_name} `);
                    }
                    await this.handleFunctionCall(msg, deepgramWs, config);
                    break;

                case 'UserStartedSpeaking':
                    console.log('[Deepgram] User Started Speaking');
                    break;

                case 'AgentThinking':
                    console.log('[Deepgram] Agent Thinking...');
                    break;

                case 'Error':
                    console.error('[Deepgram] Error:', msg);
                    break;

                default:
                    // Ignore other messages
                    break;
            }
        } catch (e: any) {
            console.error('[Deepgram] Error handling message:', e);
        }
    }

    /**
     * Handle function calls from Deepgram
     */
    private async handleFunctionCall(msg: any, deepgramWs: WebSocket, config: any) {
        // Check for 'functions' array (Deepgram/OpenAI style)
        if (msg.functions && Array.isArray(msg.functions)) {
            console.log(`[OmniOrchestrator] Processing ${msg.functions.length} function calls from 'functions' array`);
            for (const func of msg.functions) {
                // Synthesize a single-call msg structure for reuse or handle directly
                // func has { name, arguments, id, ... }
                await this.executeSingleFunctionCall(func, deepgramWs, config);
            }
            return;
        }

        // Check for 'tool_calls' array (OpenAI style)
        if (msg.tool_calls && Array.isArray(msg.tool_calls)) {
            console.log(`[OmniOrchestrator] Processing ${msg.tool_calls.length} tool calls from 'tool_calls' array`);
            for (const toolCall of msg.tool_calls) {
                if (toolCall.function) {
                    const func = {
                        name: toolCall.function.name,
                        arguments: toolCall.function.arguments,
                        id: toolCall.id
                    };
                    await this.executeSingleFunctionCall(func, deepgramWs, config);
                }
            }
            return;
        }

        // Fallback: Single function structure (Legacy or other variant)
        const function_name = msg.function_name || msg.name || msg.function_call?.name;
        const function_call_id = msg.function_call_id || msg.call_id || msg.id;
        const argsJson = msg.arguments || msg.function_call?.arguments;

        if (function_name) {
            await this.executeSingleFunctionCall({
                name: function_name,
                arguments: argsJson,
                id: function_call_id
            }, deepgramWs, config);
        } else {
            console.error('[OmniOrchestrator] Could not extract function_name from payload:', JSON.stringify(msg));
            // Don't crash, just return error
            if (deepgramWs.readyState === WebSocket.OPEN && function_call_id) {
                deepgramWs.send(JSON.stringify({
                    type: 'FunctionCallResponse',
                    function_call_id,
                    result: 'Error: Could not extract function name from request'
                }));
            }
        }
    }

    private async executeSingleFunctionCall(func: { name: string, arguments: string, id: string }, deepgramWs: WebSocket, config: any) {
        const function_name = func.name;
        const function_call_id = func.id;
        const argsJson = func.arguments;

        console.log(`[OmniOrchestrator] Executing Function: ${function_name}, ID: ${function_call_id} `);

        if (!function_name) {
            console.error('[OmniOrchestrator] Could not extract function_name from payload:', JSON.stringify(func));
            // Don't crash, just return error
            if (deepgramWs.readyState === WebSocket.OPEN && function_call_id) {
                deepgramWs.send(JSON.stringify({
                    type: 'FunctionCallResponse',
                    function_call_id,
                    result: 'Error: Could not extract function name from request'
                }));
            }
            return;
        }

        try {
            const args = typeof argsJson === 'string' ? JSON.parse(argsJson || '{}') : argsJson;
            let result: string;

            // Handle Control Tools (Handoff)
            if (function_name === 'transferToAgent') {
                const targetAgentSlug = args.agent_slug;
                console.log(`[OmniOrchestrator] Requested transfer to agent slug: ${targetAgentSlug} `);

                // Find agent by slug (need to fetch all agents to find match)
                // For efficiency, we might want to cache simple lookups, but fetching is safe
                // Find agent by slug (need to fetch all agents to find match)
                // For efficiency, we might want to cache simple lookups, but fetching is safe
                const agents = await AgentService.getAgents(this.tenantId);
                const targetAgent = agents.find((a: any) => a.slug === targetAgentSlug);

                if (targetAgent) {
                    await this.executeHandoff(targetAgent, deepgramWs, config);
                    result = `Transferring you to ${targetAgent.name}.`;
                } else {
                    result = `I couldn't find an agent with the name ${targetAgentSlug}.`;
                }
            } else if (function_name === 'transferToMaster') {
                console.log(`[OmniOrchestrator] Requested transfer to master agent`);
                const masterAgent = await AgentService.getMasterAgent(this.tenantId);

                if (masterAgent) {
                    await this.executeHandoff(masterAgent, deepgramWs, config);
                    result = `Transferring you back to the main menu.`;
                } else {
                    result = `I couldn't find the master agent.`;
                }
            }
            // Handle Business Tools (via Registry)
            else {
                result = await this.toolRegistry.execute(function_name, args);
            }

            // Send Response back to Deepgram
            const responseMsg = {
                type: 'FunctionCallResponse',
                id: function_call_id,  // Spec says 'id', not 'function_call_id'
                name: function_name,   // Spec includes 'name'
                content: result        // Spec says 'content', not 'result' (assuming result is string)
            };

            if (deepgramWs.readyState === WebSocket.OPEN) {
                deepgramWs.send(JSON.stringify(responseMsg));
            }

        } catch (error: any) {
            console.error(`[OmniOrchestrator] Error handling function call ${function_name}:`, error);

            // Send Error Response
            if (deepgramWs.readyState === WebSocket.OPEN && function_call_id) {
                deepgramWs.send(JSON.stringify({
                    type: 'FunctionCallResponse',
                    id: function_call_id,
                    name: function_name,
                    content: `Error: ${error.message}`
                }));
            }
        }
    }

    /**
     * Check if handoff should occur based on conversation
     * (Retained as Fallback or Parallel Mechanism)
     */
    private async checkForHandoff(userMessage: string, deepgramWs: WebSocket, config: any) {
        // Only check handoffs for master agents
        if (this.currentAgent.agentType !== 'master') {
            return;
        }

        try {
            // Get handoff rules for current agent
            const handoffs = await AgentService.getHandoffRules(this.tenantId, this.currentAgent.id);

            if (!handoffs || handoffs.length === 0) {
                return;
            }

            // Check each handoff rule
            for (const handoff of handoffs) {
                const keywords = handoff.keywords || [];
                const userMessageLower = userMessage.toLowerCase();

                // Check if any keyword matches
                const matched = keywords.some((keyword: string) =>
                    userMessageLower.includes(keyword.toLowerCase())
                );

                if (matched) {
                    console.log(`[OmniOrchestrator] Handoff matched! Intent: ${handoff.intent}, Target: ${handoff.toAgent.name}`);

                    // Execute handoff
                    await this.executeHandoff(handoff.toAgent, deepgramWs, config);
                    break;
                }
            }
        } catch (error) {
            console.error('[OmniOrchestrator] Error checking handoff:', error);
        }
    }

    /**
     * Execute agent handoff
     */
    private async executeHandoff(targetAgent: any, deepgramWs: WebSocket, config: any) {
        console.log(`[OmniOrchestrator] Executing handoff from ${this.currentAgent.name} to ${targetAgent.name}`);

        // Update state
        this.currentAgent = targetAgent;
        this.agentPath.push(targetAgent.id);
        this.handoffCount++;

        // Use UpdatePrompt to change the agent's system prompt (Settings can only be sent once)
        const systemPrompt = targetAgent.systemPrompt || targetAgent.instructions || `You are ${targetAgent.name}, a helpful assistant.`;

        if (!targetAgent.systemPrompt) {
            console.warn(`[OmniOrchestrator] WARNING: targetAgent.systemPrompt is undefined for ${targetAgent.name}, using fallback`);
            console.warn('[OmniOrchestrator] Agent data:', JSON.stringify(targetAgent, null, 2));
        }

        const updatePromptMessage = {
            type: 'UpdatePrompt',
            prompt: systemPrompt
        };

        console.log('[OmniOrchestrator] Sending UpdatePrompt:', JSON.stringify(updatePromptMessage, null, 2));
        if (deepgramWs.readyState === WebSocket.OPEN) {
            deepgramWs.send(JSON.stringify(updatePromptMessage));
            console.log(`[OmniOrchestrator] Sent UpdatePrompt for ${targetAgent.name}`);
        }

        // Optionally inject an agent message to announce the handoff
        const voiceConfig = targetAgent.voiceConfig as Record<string, any> || {};
        const greeting = voiceConfig.greeting || `Hello, I'm ${targetAgent.name}. How can I help you?`;

        const injectMessage = {
            type: 'InjectAgentMessage',
            message: greeting  // Correct field name per API spec
        };

        console.log('[OmniOrchestrator] Sending InjectAgentMessage:', JSON.stringify(injectMessage, null, 2));
        if (deepgramWs.readyState === WebSocket.OPEN) {
            deepgramWs.send(JSON.stringify(injectMessage));
            console.log(`[OmniOrchestrator] Injected greeting for ${targetAgent.name}`);
        }

        console.log(`[OmniOrchestrator] Handoff complete. Now using agent: ${targetAgent.name}`);
    }

    /**
     * Get conversation state (for debugging/tracking)
     */
    public getConversationState() {
        return {
            currentAgent: this.currentAgent.name,
            agentPath: this.agentPath,
            handoffCount: this.handoffCount,
            messageCount: this.conversationHistory.length
        };
    }
}
