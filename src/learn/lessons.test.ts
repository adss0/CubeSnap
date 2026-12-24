import { describe, expect, it } from 'vitest'
import { buildDemo } from './demo'
import { LESSONS, type Lesson } from './lessons'
import { CENTRES, MIDDLE_EDGES, cornersOn, edgesOn, stickersOf } from './pieces'

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'
const lesson = (id: string): Lesson => LESSONS.find((l) => l.id === id)!
const startOf = (id: string, step: number) => buildDemo(lesson(id).steps[step].demo).frames[0].facelets
const inPlace = (facelets: string, stickers: readonly number[]) => stickers.every((i) => facelets[i] === SOLVED[i])
const homePieces = (facelets: string, stickers: readonly number[], size: number) => {
  let count = 0
  for (let i = 0; i < stickers.length; i += size) if (inPlace(facelets, stickers.slice(i, i + size))) count++
  return count
}

const whiteLayer = [...edgesOn('U'), ...cornersOn('U')]
const twoLayers = [...whiteLayer, ...MIDDLE_EDGES]
const yellowCross = stickersOf('D', edgesOn('D'))
const yellowEdgesShowing = (facelets: string) => yellowCross.filter((i) => facelets[i] === 'D').length

describe('lessons', () => {
  it('ends every worked example solved, and never moves a centre', () => {
    for (const { steps } of LESSONS) {
      for (const { demo } of steps) {
        const { frames } = buildDemo(demo)
        if (!demo.fromSolved) expect(frames.at(-1)!.facelets).toBe(SOLVED)
        for (const { facelets } of frames) expect(inPlace(facelets, CENTRES)).toBe(true)
      }
    }
  })

  it('keeps the same number of coloured stickers all the way through', () => {
    for (const { steps } of LESSONS) {
      for (const { demo } of steps) {
        for (const { mask } of buildDemo(demo).frames) {
          expect([...mask].filter((m) => m === '1')).toHaveLength(new Set(demo.show).size)
        }
      }
    }
  })

  it('leaves one white edge to place in the cross lesson', () => {
    lesson('cross').steps.forEach((_, i) => expect(homePieces(startOf('cross', i), edgesOn('U'), 2)).toBe(3))
  })

  it('starts the corner lesson with the cross done and three corners home', () => {
    lesson('corners').steps.forEach((_, i) => {
      expect(inPlace(startOf('corners', i), edgesOn('U'))).toBe(true)
      expect(homePieces(startOf('corners', i), cornersOn('U'), 3)).toBe(3)
    })
  })

  it('starts the middle lesson with the white layer done and one edge missing', () => {
    lesson('middle').steps.forEach((_, i) => {
      expect(inPlace(startOf('middle', i), whiteLayer)).toBe(true)
      expect(homePieces(startOf('middle', i), MIDDLE_EDGES, 2)).toBe(3)
    })
  })

  it('starts each yellow lesson with the first two layers done', () => {
    for (const id of ['yellow-cross', 'yellow-edges', 'corner-places', 'corner-twists']) {
      lesson(id).steps.forEach((_, i) => expect(inPlace(startOf(id, i), twoLayers)).toBe(true))
    }
  })

  it('shows a line, an L and a dot in the yellow cross lesson', () => {
    expect([0, 1, 2].map((i) => yellowEdgesShowing(startOf('yellow-cross', i)))).toEqual([2, 2, 0])
    const [line, corner] = [0, 1].map((i) => startOf('yellow-cross', i))
    expect(line[30] + line[32]).toBe('DD')
    expect(corner[32] + corner[34]).toBe('DD')
  })

  it('has the yellow edges done before the corner lessons', () => {
    expect(yellowEdgesShowing(startOf('yellow-edges', 0))).toBe(4)
    for (const id of ['corner-places', 'corner-twists']) expect(inPlace(startOf(id, 0), edgesOn('D'))).toBe(true)
  })
})
