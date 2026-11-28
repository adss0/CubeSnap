import {
  COLORS,
  FACES,
  FACE_COLOR,
  STICKERS_PER_FACE,
  isCenterIndex,
  type Color,
} from '../cube/colors'
import { STANDARD_SCHEME, getScheme } from '../cube/scheme'
import { solveAssignment } from './assignment'

export type Rgb = readonly [number, number, number]
export type Lab = readonly [number, number, number]

/** The pixel data shape shared by ImageData and plain test fixtures. */
export type Pixels = { data: Uint8ClampedArray | Uint8Array; width: number; height: number }

/** A square in image pixels that frames the 3x3 face. */
export type GridSquare = { x: number; y: number; size: number }

const srgbToLinear = (channel: number): number => {
  const c = channel / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const labCurve = (t: number): number => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116)

/** sRGB (0–255) to CIELAB with a D65 white point. */
export const rgbToLab = ([r, g, b]: Rgb): Lab => {
  const lr = srgbToLinear(r)
  const lg = srgbToLinear(g)
  const lb = srgbToLinear(b)
  const x = (lr * 0.4124 + lg * 0.3576 + lb * 0.1805) / 0.95047
  const y = lr * 0.2126 + lg * 0.7152 + lb * 0.0722
  const z = (lr * 0.0193 + lg * 0.1192 + lb * 0.9505) / 1.08883
  const fx = labCurve(x)
  const fy = labCurve(y)
  const fz = labCurve(z)
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)]
}

/**
 * Lighting changes brightness far more than hue between photos, so lightness
 * counts for less than the two colour axes.
 */
const LIGHTNESS_WEIGHT = 0.5

export const labDistance = (a: Lab, b: Lab): number =>
  Math.hypot((a[0] - b[0]) * LIGHTNESS_WEIGHT, a[1] - b[1], a[2] - b[2])

const median = (values: number[]): number => {
  values.sort((a, b) => a - b)
  return values[values.length >> 1]
}

/** Median colour of a rectangle. A median ignores glare spots and the black gaps between stickers. */
export const medianRgb = (pixels: Pixels, x0: number, y0: number, x1: number, y1: number): Rgb => {
  const r: number[] = []
  const g: number[] = []
  const b: number[] = []
  const step = Math.max(1, Math.floor(Math.min(x1 - x0, y1 - y0) / 24))
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(pixels.height, y1); y += step) {
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(pixels.width, x1); x += step) {
      const i = (y * pixels.width + x) * 4
      r.push(pixels.data[i])
      g.push(pixels.data[i + 1])
      b.push(pixels.data[i + 2])
    }
  }
  if (r.length === 0) return [0, 0, 0]
  return [median(r), median(g), median(b)]
}

/** Share of each cell, measured from its centre, that gets sampled. */
const PATCH = 0.5

/** Reads the 9 sticker colours inside the grid square, row by row. */
export const sampleFace = (pixels: Pixels, square: GridSquare): Rgb[] => {
  const cell = square.size / 3
  const inset = (cell * (1 - PATCH)) / 2
  return Array.from({ length: STICKERS_PER_FACE }, (_, i) => {
    const x = square.x + (i % 3) * cell
    const y = square.y + Math.floor(i / 3) * cell
    return medianRgb(pixels, x + inset, y + inset, x + cell - inset, y + cell - inset)
  })
}

/** The default square: centred and covering 70% of the shorter side. */
export const defaultSquare = (width: number, height: number): GridSquare => {
  const size = Math.min(width, height) * 0.7
  return { x: (width - size) / 2, y: (height - size) / 2, size }
}

/** Typical sticker colours under room light, used only for the quick per-face preview. */
const REFERENCE_RGB: Record<Color, Rgb> = {
  white: [225, 228, 228],
  red: [185, 30, 45],
  green: [20, 160, 85],
  yellow: [225, 215, 40],
  orange: [240, 110, 30],
  blue: [20, 80, 190],
}
const hexToRgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
]

/** Reference colours: typical photo colours, or the colour picked in a custom scheme. */
const referenceLabs = () => {
  const scheme = getScheme()
  return COLORS.map((color) => {
    const custom = scheme[color].hex.toLowerCase() !== STANDARD_SCHEME[color].hex.toLowerCase()
    return [color, rgbToLab(custom ? hexToRgb(scheme[color].hex) : REFERENCE_RGB[color])] as const
  })
}

/** Rough guess for one sticker on its own. The full scan uses `classifyStickers` instead. */
export const guessColor = (rgb: Rgb): Color => {
  const lab = rgbToLab(rgb)
  let best: Color = 'white'
  let bestDistance = Infinity
  for (const [color, reference] of referenceLabs()) {
    const distance = labDistance(lab, reference)
    if (distance < bestDistance) {
      best = color
      bestDistance = distance
    }
  }
  return best
}

export type Detection = {
  colors: Color[]
  /** Sticker indices whose colour was a close call and is worth checking by eye. */
  uncertain: number[]
}

const UNCERTAIN_MARGIN = 0.18
const REFINE_ROUNDS = 3

const meanLab = (labs: Lab[]): Lab => {
  const sum = labs.reduce<[number, number, number]>((acc, l) => [acc[0] + l[0], acc[1] + l[1], acc[2] + l[2]], [0, 0, 0])
  return [sum[0] / labs.length, sum[1] / labs.length, sum[2] / labs.length]
}

/**
 * Classifies all 54 stickers (Kociemba order) at once. The centre stickers anchor
 * each colour, then an optimal assignment gives every colour exactly 9 stickers,
 * and the colour means are refined from those assignments a few times.
 */
export const classifyStickers = (samples: readonly Rgb[]): Detection => {
  const labs = samples.map(rgbToLab)
  const faceColors = FACES.map((face) => FACE_COLOR[face])
  let means = FACES.map((_, f) => labs[f * STICKERS_PER_FACE + 4])
  const free = labs.map((_, i) => i).filter((i) => !isCenterIndex(i))
  const slotsPerColor = STICKERS_PER_FACE - 1
  let assigned: number[] = []

  for (let round = 0; round < REFINE_ROUNDS; round++) {
    const cost = free.map((i) =>
      Array.from({ length: free.length }, (_, slot) => labDistance(labs[i], means[Math.floor(slot / slotsPerColor)])),
    )
    assigned = solveAssignment(cost).map((slot) => Math.floor(slot / slotsPerColor))
    means = FACES.map((_, f) =>
      meanLab([labs[f * STICKERS_PER_FACE + 4], ...free.filter((_, k) => assigned[k] === f).map((i) => labs[i])]),
    )
  }

  const colors: Color[] = labs.map((_, i) => faceColors[Math.floor(i / STICKERS_PER_FACE)])
  const uncertain: number[] = []
  free.forEach((i, k) => {
    colors[i] = faceColors[assigned[k]]
    const distances = means.map((m) => labDistance(labs[i], m))
    const chosen = distances[assigned[k]]
    const others = distances.filter((_, f) => f !== assigned[k])
    const runnerUp = Math.min(...others)
    const margin = (runnerUp - chosen) / (runnerUp + chosen || 1)
    if (margin < UNCERTAIN_MARGIN) uncertain.push(i)
  })
  return { colors, uncertain }
}
