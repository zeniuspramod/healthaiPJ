process.env.TURBOPACK = '0'
process.env.NEXT_PRIVATE_TURBOPACK = '0'

const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')
const { Server: SocketIOServer } = require('socket.io')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3003', 10)

const app = next({ dev, hostname, port, turbopack: false })
const handle = app.getRequestHandler()

app.prepare().then(() => {
    const httpServer = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true)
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
    global.io = io

    // Socket.IO connection handling
    io.on('connection', (socket) => {
        console.log('✅ Client connected:', socket.id)

        // Get auth data from handshake
        const { tenantId, userId } = socket.handshake.auth

        if (tenantId) {
            // Join tenant-specific room
            socket.join(`tenant:${tenantId}`)
            console.log(`📍 Socket ${socket.id} joined room: tenant:${tenantId}`)
        }

        if (userId) {
            // Join user-specific room for personal notifications
            socket.join(`user:${userId}`)
        }

        // Handle custom events
        socket.on('ping', () => {
            socket.emit('pong')
        })

        socket.on('disconnect', (reason) => {
            console.log('❌ Client disconnected:', socket.id, 'Reason:', reason)
        })

        socket.on('error', (error) => {
            console.error('Socket error:', error)
        })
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
║  ⚡ Socket.IO Real-time Server Active                 ║
╠════════════════════════════════════════════════════════╣
║  📡 HTTP Server: http://${hostname}:${port}${' '.repeat(Math.max(0, 21 - hostname.length - port.toString().length))}║
║  🔌 WebSocket: ws://${hostname}:${port}/api/socket/io${' '.repeat(Math.max(0, 14 - hostname.length - port.toString().length))}║
║  🌍 Environment: ${dev ? 'Development' : 'Production'}${' '.repeat(Math.max(0, 29 - (dev ? 'Development' : 'Production').length))}║
╚════════════════════════════════════════════════════════╝
            `)
        })
})
