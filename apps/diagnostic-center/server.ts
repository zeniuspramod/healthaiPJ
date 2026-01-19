import { createServer } from 'http'
import { parse } from 'url'
import next from 'next'
import { Server as SocketIOServer } from 'socket.io'
import { WebSocketServer } from 'ws'
import {
    OmniChannelOrchestrator,
    BrowserVoiceTestOrchestrator,
    ToolRegistry,
    createTools,
    UnifiedAppointmentService,
    IntegrationConfigurationService,
    decryptConfig
} from '@healthai/services'
import { getDiagnosticTenantContext } from '@healthai/database'

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3003', 10)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app.prepare().then(() => {
    const httpServer = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url || '', true)
            await handle(req, res, parsedUrl)
        } catch (err) {
            console.error('Error occurred handling', req.url, err)
            res.statusCode = 500
            res.end('internal server error')
        }
    })

    // Initialize Socket.IO
    const io = new SocketIOServer(httpServer, {
        path: '/api/socket/io',
        addTrailingSlash: false,
        cors: {
            origin: process.env.NEXT_PUBLIC_APP_URL || '*',
            methods: ['GET', 'POST'],
            credentials: true
        }
    })

    // Make io globally available
    // @ts-ignore
    global.io = io

    // Socket.IO connection handling
    io.on('connection', (socket) => {
        console.log('✅ Client connected:', socket.id)

        // Get auth data from handshake
        const { tenantId, userId } = socket.handshake.auth

        if (tenantId) {
            socket.join(`tenant:${tenantId}`)
            console.log(`📍 Socket ${socket.id} joined room: tenant:${tenantId}`)
        }

        if (userId) {
            socket.join(`user:${userId}`)
        }

        socket.on('disconnect', (reason) => {
            console.log('❌ Client disconnected:', socket.id, 'Reason:', reason)
        })
    })

    // Initialize Voice Agent WebSocket Server
    const voiceWss = new WebSocketServer({ noServer: true })

    // Initialize Voice Test WebSocket Server (for browser testing)
    const voiceTestWss = new WebSocketServer({ noServer: true })

    voiceWss.on('connection', async (ws, req) => {
        console.log('[Voice Server] New Connection')
        console.log('[Voice Server] Connection URL:', req.url)

        const url = new URL(req.url || '', `http://${req.headers.host}`)
        let tenantId = url.searchParams.get('tenantId')

        // Buffer messages until we have the tenantId and config
        const messageBuffer: any[] = [];
        const bufferListener = (data: any) => {
            messageBuffer.push(data);

            // Try to extract tenantId from 'start' event if not already found
            if (!tenantId) {
                try {
                    const msg = JSON.parse(data.toString());
                    if (msg.event === 'start' && msg.start?.customParameters?.tenantId) {
                        tenantId = msg.start.customParameters.tenantId;
                        console.log('[Voice Server] Extracted Tenant ID from parameters:', tenantId);
                        initializeSession();
                    }
                } catch (e) {
                    console.error('[Voice Server] Error parsing early message', e);
                }
            }
        };


        ws.on('message', bufferListener);

        // If tenantId was in URL, we can start immediately (but still need to respect buffer order)
        // But better to unify logic: always wait for 'start' or just start if we have tenantId?
        // If we have tenantId from URL, we still need to wait for 'start' to know streamSid? relative to logic?
        // No, Orchestrator handles that.
        // But we need to Init the Orchestrator first.

        const initializeSession = async () => {
            // Stop buffering new messages? No, keep buffering until Orchestrator is ready.
            // Actually, we should probably pause processing or handle concurrency. 
            // Simplest: Just run the logic.

            if (!tenantId) return; // Should not happen if called from check

            try {
                // Initialize Services for this connection
                const { db } = await getDiagnosticTenantContext(tenantId)

                // Voice Agent Adapter
                // Uses generic slot method for initial availability check
                // Can be enhanced to ask for test type first for better filtering
                const appointmentServiceAdapter = {
                    getAvailableSlots: async (doctorId: string, date: Date) => {
                        // Use generic method - returns all available capacity blocks
                        const slots = await UnifiedAppointmentService.getAvailableSlotsGeneric(
                            tenantId!,
                            'consultation', // Default to consultation for voice agent
                            date,
                            doctorId
                        )
                        // Transform to format expected by voice tools
                        return slots.map(slot => ({
                            start: new Date(`${date.toISOString().split('T')[0]}T${slot.time}`),
                            available: slot.available,
                            capacityBlockId: slot.capacityBlockId
                        }))
                    },
                    confirmAppointment: async (appointmentId: string) => {
                        return UnifiedAppointmentService.confirmAppointment(tenantId!, appointmentId)
                    },
                    findActiveAppointmentByPhone: async (phoneNumber: string) => {
                        return UnifiedAppointmentService.findActiveAppointmentByPhone(tenantId!, phoneNumber)
                    }
                }

                // Initialize Tools
                const toolRegistry = new ToolRegistry()
                const tools = createTools(appointmentServiceAdapter)
                tools.forEach(t => toolRegistry.register(t))

                // Get master agent using AgentService
                const { AgentService, VoiceProviderService } = await import('@healthai/services')

                let masterAgent
                try {
                    masterAgent = await AgentService.getMasterAgent(tenantId)
                } catch (error) {
                    console.error(`[Voice Server] No master agent configured for tenant ${tenantId}`, error)
                    ws.close()
                    return
                }

                if (!masterAgent.isActive) {
                    console.error(`[Voice Server] Master agent is inactive for tenant ${tenantId}`)
                    ws.close()
                    return
                }

                // Get voice provider using VoiceProviderService
                let voiceProvider
                try {
                    voiceProvider = await VoiceProviderService.getProviderForAgent(tenantId, masterAgent)
                } catch (error) {
                    console.error(`[Voice Server] Failed to get voice provider for tenant ${tenantId}`, error)
                    ws.close()
                    return
                }

                console.log(`[Voice Server] Using provider: ${voiceProvider.getProviderName()}`)

                // Get voice config from agent
                const voiceConfig = masterAgent.voiceConfig as Record<string, any> || {}

                // Initialize OmniChannel Orchestrator with master agent
                const deepgramApiKey = (voiceProvider as any).getApiKey()
                const orchestrator = new OmniChannelOrchestrator(
                    deepgramApiKey,
                    toolRegistry,
                    tenantId,
                    masterAgent
                )

                console.log('[Voice Server] Initializing OmniChannel Orchestrator...')

                // Handover to Orchestrator with agent config
                orchestrator.handleConnection(ws, {
                    systemPrompt: masterAgent.systemPrompt,
                    voiceId: voiceConfig.voiceId || 'aura-asteria-en',
                    firstMessage: voiceConfig.greeting
                })

                // Replay Buffered Messages
                console.log(`[Voice Server] Replaying ${messageBuffer.length} buffered messages...`)
                ws.removeListener('message', bufferListener); // Stop buffering

                for (const msg of messageBuffer) {
                    ws.emit('message', msg);
                }

            } catch (error) {
                console.error('[Voice Server] Error in session initialization', error)
                ws.close()
            }
        }

        // Diagnostic: If tenantId was in URL, start. Otherwise wait for 'start' message.
        if (tenantId) {
            console.log('[Voice Server] Tenant ID found in URL, initializing...');
            initializeSession();
        } else {
            console.log('[Voice Server] Waiting for start message to extract Tenant ID...');
        }
    })

    // Voice Test WebSocket Connection Handler
    voiceTestWss.on('connection', async (ws, req) => {
        console.log('[VoiceTest Server] New browser test connection')

        const url = new URL(req.url || '', `http://${req.headers.host}`)
        const tenantId = url.searchParams.get('tenantId')
        const agentId = url.searchParams.get('agentId')

        if (!tenantId || !agentId) {
            console.error('[VoiceTest Server] Missing tenantId or agentId')
            ws.close()
            return
        }

        try {
            // Get database context
            const { db } = await getDiagnosticTenantContext(tenantId)

            // Load agent
            const agent = await db.agent.findUnique({
                where: { id: agentId }
            })

            if (!agent) {
                console.error('[VoiceTest Server] Agent not found:', agentId)
                ws.close()
                return
            }

            console.log('[VoiceTest Server] Agent loaded:', agent.name)

            // Get Voice Provider (using robust service)
            const { VoiceProviderService } = await import('@healthai/services')
            let voiceProvider
            try {
                voiceProvider = await VoiceProviderService.getProviderForAgent(tenantId, agent)
            } catch (error) {
                console.error('[VoiceTest Server] Failed to get voice provider:', error)
                ws.close()
                return
            }

            if (voiceProvider.getProviderName() !== 'deepgram') {
                console.error('[VoiceTest Server] Only Deepgram provider is supported for browser testing currently.')
                ws.close()
                return
            }

            // Get API Key (accessing specific Deepgram method)
            const deepgramApiKey = (voiceProvider as any).getApiKey()

            console.log('[VoiceTest Server] Using provider:', voiceProvider.getProviderName())

            // Voice Test Adapter
            const appointmentServiceAdapter = {
                getAvailableSlots: async (doctorId: string, date: Date) => {
                    const slots = await UnifiedAppointmentService.getAvailableSlotsGeneric(
                        tenantId,
                        'consultation',
                        date,
                        doctorId
                    )
                    return slots.map(slot => ({
                        start: new Date(`${date.toISOString().split('T')[0]}T${slot.time}`),
                        available: slot.available,
                        capacityBlockId: slot.capacityBlockId
                    }))
                },
                confirmAppointment: async (appointmentId: string) => {
                    return UnifiedAppointmentService.confirmAppointment(tenantId, appointmentId)
                },
                findActiveAppointmentByPhone: async (phoneNumber: string) => {
                    return UnifiedAppointmentService.findActiveAppointmentByPhone(tenantId, phoneNumber)
                }
            }
            const toolDefinitions = createTools(appointmentServiceAdapter)
            const toolRegistry = new ToolRegistry()

            // Only register allowed tools or all tools? 
            // For testing, let's register all, but maybe filter later if needed.
            // Deepgram will receive only those we send in config.
            toolDefinitions.forEach(t => toolRegistry.register(t))

            // Create test orchestrator
            const orchestrator = new BrowserVoiceTestOrchestrator(
                ws,
                agent,
                deepgramApiKey,
                toolRegistry
            )

            // Start the session
            await orchestrator.start()

            // Handle messages from browser
            ws.on('message', (data) => {
                orchestrator.handleBrowserMessage(data)
            })

            // Handle disconnect
            ws.on('close', () => {
                console.log('[VoiceTest Server] Browser disconnected')
                orchestrator.stop()
            })

        } catch (error) {
            console.error('[VoiceTest Server] Error:', error)
            ws.close()
        }
    })

    // Handle Upgrade Requests
    httpServer.on('upgrade', (request, socket, head) => {
        const parsedUrl = parse(request.url || '', true)
        const pathname = parsedUrl.pathname

        console.log('[Server] Upgrade request URL:', request.url)

        if (pathname === '/api/voice/stream') {
            console.log('[Server] Upgrading to Voice Agent WS')
            voiceWss.handleUpgrade(request, socket, head, (ws) => {
                voiceWss.emit('connection', ws, request)
            })
        } else if (pathname?.startsWith('/api/voice/test')) {
            console.log('[Server] Upgrading to Voice Test WS')
            voiceTestWss.handleUpgrade(request, socket, head, (ws) => {
                voiceTestWss.emit('connection', ws, request)
            })
        }
    })

    httpServer
        .once('error', (err) => {
            console.error(err)
            process.exit(1)
        })
        .listen(port, () => {
            console.log(`
╔════════════════════════════════════════════════════════╗
║  🏥 Diagnostic Center Server                          ║
║  ⚡ Socket.IO Active: /api/socket/io                  ║
║  🎙️ Voice Agent Active: /api/voice/stream             ║
║  🧪 Voice Test Active: /api/voice/test                ║
╠════════════════════════════════════════════════════════╣
║  📡 HTTP Server: http://${hostname}:${port}                  ║
║  🌍 Environment: ${dev ? 'Development' : 'Production'}            ║
╚════════════════════════════════════════════════════════╝
            `)
        })
})
