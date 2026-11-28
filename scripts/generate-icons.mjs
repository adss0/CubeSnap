// Draws the CubeSnap app icons (the favicon's 3x3 sticker grid) as PNGs, with no dependencies.
// Run with: node scripts/generate-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BACKGROUND = [0x0b, 0x0c, 0x0e]
const STICKERS = ['#f5f5f5', '#d32f2f', '#2e9d4f', '#fdd835', '#1e63d6', '#f57c00', '#2e9d4f', '#f5f5f5', '#d32f2f']
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))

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

/** Inside a rounded rectangle? Coordinates are in the 30-unit design grid. */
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
        const u = ((px + ((s % samples) + 0.5) / samples) / size) * 30
        const v = ((py + (Math.floor(s / samples) + 0.5) / samples) / size) * 30
        const scale = 1 - padding * 2
        const x = (u - 15) / scale + 15
        const y = (v - 15) / scale + 15
        let color = BACKGROUND
        for (let i = 0; i < 9; i++) {
          if (inRoundedRect(x, y, 2 + (i % 3) * 9, 2 + Math.floor(i / 3) * 9, 8, 1.5)) color = hex(STICKERS[i])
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
  ['public/icons/icon-192.png', 192, 0.04],
  ['public/icons/icon-512.png', 512, 0.04],
  ['public/icons/maskable-512.png', 512, 0.14],
  ['public/icons/apple-touch-icon.png', 180, 0.08],
]
for (const [path, size, padding] of icons) {
  writeFileSync(path, drawIcon(size, padding))
  console.log(`wrote ${path}`)
}
