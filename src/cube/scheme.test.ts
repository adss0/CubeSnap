import { afterEach, describe, expect, it } from 'vitest'
import { describeSegment, stageInfo } from './beginner'
import { describeMove, parseMove } from './moves'
import { STANDARD_SCHEME, colorLetter, inSchemeWords, setScheme } from './scheme'
import { solvedColors } from './state'
import { validateColors } from './validate'

const PINK_LEFT = { ...STANDARD_SCHEME, orange: { name: 'pink', hex: '#ff69b4' } }

describe('colour schemes', () => {
  afterEach(() => setScheme(STANDARD_SCHEME))

  it('uses the standard names by default', () => {
    expect(describeMove(parseMove('L'))).toContain('(orange centre)')
    expect(colorLetter('orange')).toBe('O')
  })

  it('renames a face colour everywhere text mentions it', () => {
    setScheme(PINK_LEFT)
    expect(describeMove(parseMove('L'))).toContain('(pink centre)')
    expect(colorLetter('orange')).toBe('P')
    expect(describeSegment({ stage: 'corners', piece: { kind: 'corner', colors: ['white', 'orange', 'green'] }, moves: [] })).toBe(
      'Insert the white–pink–green corner',
    )
    const colors = solvedColors()
    colors[0] = 'orange'
    const result = validateColors(colors)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.errors.join(' ')).toContain('10 pink stickers')
  })

  it('rewrites stage text with the scheme names, keeping capitals', () => {
    setScheme({ ...STANDARD_SCHEME, white: { name: 'silver', hex: '#c0c0c0' } })
    expect(stageInfo('cross').title).toBe('Silver cross')
    expect(inSchemeWords('the white layer')).toBe('the silver layer')
  })
})
