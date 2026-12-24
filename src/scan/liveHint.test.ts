import { describe, expect, it } from 'vitest'
import type { Color } from '../cube/colors'
import { liveHint } from './liveHint'

const reading = (centre: Color): Color[] => Array.from({ length: 9 }, (_, i) => (i === 4 ? centre : 'blue'))

describe('liveHint', () => {
  it('asks to hold steady once the right centre is showing', () => {
    expect(liveHint(reading('green'), 'F', new Set())).toBe('Hold steady')
  })

  it('names the centre it still needs', () => {
    expect(liveHint(reading('red'), 'F', new Set())).toBe('Looking for the green centre')
  })

  it('moves you on when the last face is still showing', () => {
    expect(liveHint(reading('green'), 'R', new Set(['F']))).toBe('green is done. Turn to red.')
  })
})
