import { describe, expect, it } from 'vitest'
import Cube from '../vendor/cubejs/index.js'
import { STAGE_ORDER, simplifyMoves, solveBeginner } from './beginner'
import { applyAlgorithm } from './state'

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

describe('beginner solver', () => {
  it('merges neighbouring turns of the same face', () => {
    expect(simplifyMoves(['D', 'D'])).toEqual(['D2'])
    expect(simplifyMoves(['D', "D'"])).toEqual([])
    expect(simplifyMoves(['R', 'D2', 'D', 'U'])).toEqual(['R', "D'", 'U'])
  })

  it('returns nothing for a solved cube', () => {
    expect(solveBeginner(SOLVED)).toEqual([])
  })

  it('solves 1,000 random scrambles, with stages in order', () => {
    let total = 0
    for (let n = 0; n < 1000; n++) {
      const start = Cube.random().asString()
      const segments = solveBeginner(start)
      const stageIndexes = segments.map((s) => STAGE_ORDER.indexOf(s.stage))
      expect(stageIndexes).toEqual([...stageIndexes].sort((a, b) => a - b))
      const moves = segments.flatMap((s) => s.moves)
      total += moves.length
      expect(applyAlgorithm(start, moves.join(' '))).toBe(SOLVED)
    }
    expect(total / 1000).toBeLessThan(200)
  }, 120_000)
})
