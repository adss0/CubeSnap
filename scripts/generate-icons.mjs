// Draws the CubeSnap app icons (the same mark as favicon.svg) as PNGs, with no dependencies.
// Run with: node scripts/generate-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

const BACKGROUND = hex('#15171b')
const TILE = 6
const TILE_RADIUS = 1.4
/** Eight tiles in a grid, and the last one snapping into place. In the favicon's 32-unit grid. */
const TILES = Array.from({ length: 9 }, (_, i) => {
  const last = i === 2
  return {
    x: 5 + (i % 3) * 6.8 + (last ? 2.2 : 0),
    y: 8.4 + Math.floor(i / 3) * 6.8 - (last ? 2.2 : 0),
    color: hex(last ? '#c5f36a' : '#f3f3f0'),
  }
})

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
const crc32 = (buffer) => {
  let c = 0xffffffff
  for (const byte of buffer) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
const chunk = (type, data) => {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

/** Inside a rounded rectangle? Coordinates are in the 32-unit design grid. */
const inRoundedRect = (x, y, left, top, size, radius) => {
  if (x < left || y < top || x > left + size || y > top + size) return false
  const cx = Math.min(Math.max(x, left + radius), left + size - radius)
  const cy = Math.min(Math.max(y, top + radius), top + size - radius)
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2
}

/** `padding` shrinks the grid for maskable icons, whose edges may be cropped. */
const drawIcon = (size, padding) => {
  const raw = Buffer.alloc((size * 4 + 1) * size)
  const samples = 4
  for (let py = 0; py < size; py++) {
    raw[py * (size * 4 + 1)] = 0
    for (let px = 0; px < size; px++) {
      const sum = [0, 0, 0]
      for (let s = 0; s < samples * samples; s++) {
        const u = ((px + ((s % samples) + 0.5) / samples) / size) * 32
        const v = ((py + (Math.floor(s / samples) + 0.5) / samples) / size) * 32
        const scale = 1 - padding * 2
        const x = (u - 16) / scale + 16
        const y = (v - 16) / scale + 17
        let color = BACKGROUND
        for (const tile of TILES) {
          if (inRoundedRect(x, y, tile.x, tile.y, TILE, TILE_RADIUS)) color = tile.color
        }
        for (let c = 0; c < 3; c++) sum[c] += color[c]
      }
      const o = py * (size * 4 + 1) + 1 + px * 4
      for (let c = 0; c < 3; c++) raw[o + c] = Math.round(sum[c] / (samples * samples))
      raw[o + 3] = 255
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const icons = [
  ['public/icons/icon-192.png', 192, 0],
  ['public/icons/icon-512.png', 512, 0],
  ['public/icons/maskable-512.png', 512, 0.13],
  ['public/icons/apple-touch-icon.png', 180, 0.02],
]
for (const [path, size, padding] of icons) {
  writeFileSync(path, drawIcon(size, padding))
  console.log(`wrote ${path}`)
}
