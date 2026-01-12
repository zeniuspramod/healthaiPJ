process.env.TURBOPACK = '0'
process.env.NEXT_PRIVATE_TURBOPACK = '0'

const { createServer } = require('http')
const { parse } = require('url')
const next = require('next')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = parseInt(process.env.PORT || '3001', 10)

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

    httpServer
        .once('error', (err) => {
            console.error(err)
            process.exit(1)
        })
        .listen(port, () => {
            console.log(`
╔════════════════════════════════════════════════════════╗
║  🏥 Tenant Portal Server                              ║
║  🎨 CSS Compilation Active (No Turbopack)            ║
╠════════════════════════════════════════════════════════╣
║  📡 HTTP Server: http://${hostname}:${port}${' '.repeat(Math.max(0, 21 - hostname.length - port.toString().length))}║
║  🌍 Environment: ${dev ? 'Development' : 'Production'}${' '.repeat(Math.max(0, 29 - (dev ? 'Development' : 'Production').length))}║
╚════════════════════════════════════════════════════════╝
            `)
        })
})