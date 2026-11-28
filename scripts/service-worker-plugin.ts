import { createHash } from 'node:crypto'
import { readdirSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import type { Plugin } from 'vite'

const listFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? listFiles(join(dir, entry.name)) : [join(dir, entry.name)],
  )

const workerSource = (cacheName: string, files: string[]) => `// Generated at build time by scripts/service-worker-plugin.ts
const CACHE = ${JSON.stringify(cacheName)}
const PRECACHE = ${JSON.stringify(files)}

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((key) => key.startsWith('cubesnap-') && key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const request = event.request
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return
  if (request.mode === 'navigate') {
    // Network first for the page, so a new version shows up as soon as you are online.
    event.respondWith(
      fetch(request).catch(() => caches.match(new URL('./index.html', self.registration.scope).href, { ignoreVary: true })),
    )
    return
  }
  // ignoreVary: module scripts carry an Origin header the precache requests did not.
  event.respondWith(caches.match(request, { ignoreVary: true }).then((hit) => hit ?? fetch(request)))
})
`

/** Emits sw.js, which precaches the whole build (page, chunks, solver worker, icons) for offline use. */
export const serviceWorker = (publicDir = 'public'): Plugin => ({
  name: 'cubesnap-service-worker',
  apply: 'build',
  generateBundle(_, bundle) {
    const publicFiles = listFiles(publicDir).map((file) => relative(publicDir, file).split(sep).join('/'))
    const files = ['./', './index.html', ...[...Object.keys(bundle).filter((file) => file !== 'index.html'), ...publicFiles].map((file) => `./${file}`)]
    const version = createHash('sha256').update(workerSource('', files)).digest('hex').slice(0, 12)
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: workerSource(`cubesnap-${version}`, files) })
  },
})
