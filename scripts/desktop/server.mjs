// Serves the installed build on localhost and opens it in its own window.
// Localhost is a secure context, so the camera and offline cache work.
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { dirname, extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'app')
// Fixed, because saved cubes and times belong to this exact address.
const PORT = 41730
const URL_TO_OPEN = `http://localhost:${PORT}/`
// The app is cached after its first load, so the server is only needed at launch.
const IDLE_EXIT_MS = 10 * 60 * 1000

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
}

const openWindow = () => {
  if (process.argv.includes('--no-open')) return
  const folders = [process.env['ProgramFiles'], process.env['ProgramFiles(x86)'], process.env.LOCALAPPDATA].filter(Boolean)
  const browser = ['Google\\Chrome\\Application\\chrome.exe', 'Microsoft\\Edge\\Application\\msedge.exe']
    .flatMap((path) => folders.map((folder) => join(folder, path)))
    .find((path) => existsSync(path))
  const [command, args] = browser ? [browser, [`--app=${URL_TO_OPEN}`]] : ['explorer.exe', [URL_TO_OPEN]]
  spawn(command, args, { detached: true, stdio: 'ignore' }).unref()
}

let idleTimer
const stayAlive = () => {
  clearTimeout(idleTimer)
  idleTimer = setTimeout(() => process.exit(0), IDLE_EXIT_MS)
}

const server = createServer(async (request, response) => {
  stayAlive()
  try {
    const path = decodeURIComponent(new URL(request.url, URL_TO_OPEN).pathname)
    const file = normalize(join(ROOT, path === '/' ? 'index.html' : path))
    if (!file.startsWith(ROOT + sep)) throw new Error('Outside the app folder')
    const body = await readFile(file)
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-cache' })
    response.end(body)
  } catch {
    response.writeHead(404).end('Not found')
  }
})

server.on('error', (error) => {
  // Already running from an earlier launch: just open another window.
  if (error.code === 'EADDRINUSE') openWindow()
  else throw error
})
server.listen(PORT, 'localhost', () => {
  stayAlive()
  openWindow()
})
