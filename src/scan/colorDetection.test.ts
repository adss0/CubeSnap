import { describe, expect, it } from 'vitest'
import { FACES, STICKERS_PER_FACE, type Color } from '../cube/colors'
import { randomColors } from '../cube/state'
import { solveAssignment } from './assignment'
import { classifyStickers, defaultSquare, guessColor, rgbToLab, sampleFace, type Rgb } from './colorDetection'

/** Seeded random numbers so failures can be reproduced. */
const makeRandom = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 2 ** 32
}

/** Sticker colours as a phone camera tends to see them. */
const PHOTO_RGB: Record<Color, Rgb> = {
  white: [210, 214, 216],
  red: [170, 28, 40],
  green: [28, 150, 82],
  yellow: [214, 200, 46],
  orange: [228, 100, 36],
  blue: [26, 76, 176],
}

type Lighting = { gain: number; tint: Rgb; noise: number }

const SIZE = 240

/** Draws one face as a photo: black frame, 3x3 stickers, lighting and noise. */
const renderFace = (stickers: readonly Color[], light: Lighting, random: () => number) => {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4)
  const square = defaultSquare(SIZE, SIZE)
  const cell = square.size / 3
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const cx = (x - square.x) / cell
      const cy = (y - square.y) / cell
      const inside = cx >= 0 && cy >= 0 && cx < 3 && cy < 3
      const onGap = inside && (cx % 1 < 0.08 || cx % 1 > 0.92 || cy % 1 < 0.08 || cy % 1 > 0.92)
      const base: Rgb = inside && !onGap ? PHOTO_RGB[stickers[Math.floor(cy) * 3 + Math.floor(cx)]] : [15, 15, 18]
      const i = (y * SIZE + x) * 4
      for (let c = 0; c < 3; c++) {
        data[i + c] = base[c] * light.gain * light.tint[c] + (random() - 0.5) * light.noise
      }
      data[i + 3] = 255
    }
  }
  return { pixels: { data, width: SIZE, height: SIZE }, square }
}

const scanCube = (colors: readonly Color[], random: () => number, spread: number) =>
  FACES.flatMap((_, f) => {
    const light: Lighting = {
      gain: 1 - spread / 2 + random() * spread,
      tint: [1 + (random() - 0.5) * spread * 0.3, 1, 1 + (random() - 0.5) * spread * 0.3],
      noise: 30,
    }
    const { pixels, square } = renderFace(colors.slice(f * STICKERS_PER_FACE, (f + 1) * STICKERS_PER_FACE), light, random)
    return sampleFace(pixels, square)
  })

describe('colour detection', () => {
  it('converts white and black to CIELAB', () => {
    const white = rgbToLab([255, 255, 255])
    expect(white[0]).toBeCloseTo(100, 0)
    expect(Math.abs(white[1])).toBeLessThan(0.5)
    expect(rgbToLab([0, 0, 0])[0]).toBeCloseTo(0, 5)
  })

  it('solves the assignment problem optimally', () => {
    const cost = [
      [4, 1, 3],
      [2, 0, 5],
      [3, 2, 2],
    ]
    expect(solveAssignment(cost)).toEqual([1, 0, 2])
  })

  it('samples the sticker colours of a rendered face', () => {
    const random = makeRandom(1)
    const stickers: Color[] = ['white', 'red', 'green', 'yellow', 'orange', 'blue', 'white', 'red', 'green']
    const { pixels, square } = renderFace(stickers, { gain: 1, tint: [1, 1, 1], noise: 10 }, random)
    expect(sampleFace(pixels, square).map(guessColor)).toEqual(stickers)
  })

  it('reads whole cubes correctly under uneven lighting', () => {
    const random = makeRandom(42)
    for (let n = 0; n < 40; n++) {
      const colors = randomColors()
      const detection = classifyStickers(scanCube(colors, random, 0.5))
      expect(detection.colors).toEqual(colors)
    }
  })

  it('always gives each colour exactly nine stickers', () => {
    const random = makeRandom(7)
    for (let n = 0; n < 20; n++) {
      const detection = classifyStickers(scanCube(randomColors(), random, 0.9))
      for (const face of FACES) {
        const color = detection.colors[FACES.indexOf(face) * STICKERS_PER_FACE + 4]
        expect(detection.colors.filter((c) => c === color)).toHaveLength(9)
      }
    }
  })
})
