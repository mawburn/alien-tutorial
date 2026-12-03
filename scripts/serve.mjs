import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../docs', import.meta.url))
const types = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.json': 'application/json' }
const requestedPort = Number(process.argv[2] ?? 4173)
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname))
    if (!file.startsWith(root + sep)) { response.writeHead(404).end(); return }
    const data = await readFile(file)
    response.writeHead(200, { 'content-type': (types[extname(file)] ?? 'text/plain') + '; charset=utf-8' }).end(data)
  } catch {
    response.writeHead(404).end('File not found')
  }
})

server.listen(requestedPort, '127.0.0.1', () => console.log('Local preview: http://127.0.0.1:' + server.address().port + '/'))
