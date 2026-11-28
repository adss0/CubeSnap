import { describe, expect, it } from 'vitest'
import type { Color } from '../cube/colors'
import { STEADY_READINGS, steadyTracker } from './useLiveReadout'

const face = (centre: Color): Color[] => ['white', 'red', 'green', 'blue', centre, 'yellow', 'orange', 'red', 'green']

describe('live readout steadiness', () => {
  it('fires once after enough identical readings, and again only after a change', () => {
    const isSteady = steadyTracker()
    const results = Array.from({ length: STEADY_READINGS + 3 }, () => isSteady(face('green')))
    expect(results.filter(Boolean)).toHaveLength(1)
    expect(results[STEADY_READINGS - 1]).toBe(true)

    expect(isSteady(face('red'))).toBe(false)
    const after = Array.from({ length: STEADY_READINGS - 1 }, () => isSteady(face('red')))
    expect(after.at(-1)).toBe(true)
  })

  it('does not fire while the reading keeps changing', () => {
    const isSteady = steadyTracker()
    const colours: Color[] = ['green', 'red', 'green', 'red', 'green', 'red']
    expect(colours.some((c) => isSteady(face(c)))).toBe(false)
  })
})
