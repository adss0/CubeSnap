import { describe, expect, it } from 'vitest'
import { parseAlgorithm } from '../cube/moves'
import { applyAlgorithm } from '../cube/state'
import { validateColors } from '../cube/validate'
import { colorsFromFacelets } from '../cube/state'
import { turnOver } from '../learn/demo'
import { CENTRES, MIDDLE_EDGES, cornersOn, edgesOn, stickersOf } from '../learn/pieces'
import { CASES, GROUPS, type AlgCase } from './cases'
import { caseStats, parseTrainer, pickCase, type CaseTime } from './record'
import { caseStart, makeDrill, tidy } from './setup'

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'
/** Positions with white-top letters, so the solver's own model can check them. */
const startOf = (algCase: AlgCase) => turnOver(caseStart(algCase).facelets)
const group = (id: string) => GROUPS.find((g) => g.id === id)!.cases
const byId = (id: string) => CASES.find((c) => c.id === id)!
const firstTwoLayers = [...CENTRES, ...MIDDLE_EDGES, ...edgesOn('D'), ...cornersOn('D')]
const topEdges = stickersOf('U', edgesOn('U'))
const topCorners = stickersOf('U', cornersOn('U'))
const up = (facelets: string, stickers: readonly number[]) => stickers.filter((i) => facelets[i] === 'U')

describe('trainer cases', () => {
  it('solves every case with its algorithm, checked with the solver model', () => {
    for (const c of CASES) {
      expect(startOf(c)).not.toBe(SOLVED)
      expect(applyAlgorithm(startOf(c), c.moves)).toBe(SOLVED)
      expect(validateColors(colorsFromFacelets(startOf(c))).ok).toBe(true)
    }
  })

  it('starts every case with the first two layers done', () => {
    for (const c of CASES) for (const i of firstTwoLayers) expect(startOf(c)[i]).toBe(SOLVED[i])
  })

  it('shows the edges each cross case describes', () => {
    expect(up(startOf(byId('line')), topEdges).sort()).toEqual([3, 5])
    expect(up(startOf(byId('corner')), topEdges).sort()).toEqual([1, 3])
    expect(up(startOf(byId('dot')), topEdges)).toEqual([])
  })

  it('keeps the cross and shows the corners each face case describes', () => {
    for (const c of group('corners-up')) expect(up(startOf(c), topEdges)).toHaveLength(4)
    const corners = (id: string) => up(startOf(byId(id)), topCorners).sort()
    expect(corners('sune')).toEqual([6])
    expect(startOf(byId('sune'))[20]).toBe('U')
    expect(corners('antisune')).toEqual([2])
    expect(startOf(byId('antisune'))[18]).toBe('U')
    expect(corners('h')).toEqual([])
    expect([9, 11, 36, 38].map((i) => startOf(byId('h'))[i]).join('')).toBe('UUUU')
    expect(corners('pi')).toEqual([])
    expect([36, 38].map((i) => startOf(byId('pi'))[i]).join('')).toBe('UU')
    expect(corners('headlights')).toEqual([6, 8])
    expect([45, 47].map((i) => startOf(byId('headlights'))[i]).join('')).toBe('UU')
    expect(corners('t')).toEqual([2, 8])
    expect([18, 47].map((i) => startOf(byId('t'))[i]).join('')).toBe('UU')
    expect(corners('bowtie')).toEqual([2, 6])
    expect(startOf(byId('bowtie'))[20]).toBe('U')
  })

  it('has the whole top done before pieces are moved home', () => {
    for (const c of [...group('corners-home'), ...group('edges-home')]) expect(startOf(c).slice(0, 9)).toBe('UUUUUUUUU')
  })

  it('shows matching corners where the text says', () => {
    const pairs = (id: string) => [[36, 38], [18, 20], [9, 11], [45, 47]].map(([a, b]) => startOf(byId(id))[a] === startOf(byId(id))[b])
    expect(pairs('adjacent')).toEqual([true, false, false, false])
    expect(pairs('diagonal')).toEqual([false, false, false, false])
    for (const c of group('edges-home')) expect(pairs(c.id)).toEqual([true, true, true, true])
  })

  it('moves the last edges the way the text says', () => {
    // The colour of the edge on the front, right, back and left, and whether each side's corners agree.
    const edges = (id: string) => [19, 10, 46, 37].map((i) => startOf(byId(id))[i]).join('')
    const corners = (id: string) => [18, 9, 45, 36].map((i) => startOf(byId(id))[i]).join('')
    for (const id of ['ua', 'ub', 'opposite', 'neighbours']) expect([...corners(id)].sort().join('')).toBe('BFLR')
    for (const id of ['ua', 'ub']) expect(edges(id)[2]).toBe(corners(id)[2])
    const step = (id: string) => [0, 1, 3].map((i) => (corners(id).indexOf(edges(id)[i]) - i + 4) % 4)
    // Front goes to the right, right to the left, left to the front: anticlockwise from above.
    expect(step('ua')).toEqual([1, 2, 1])
    expect(step('ub')).toEqual([3, 3, 2])
    expect([0, 1, 2, 3].map((i) => (corners('opposite').indexOf(edges('opposite')[i]) - i + 4) % 4)).toEqual([2, 2, 2, 2])
    const next = [0, 1, 2, 3].map((i) => (corners('neighbours').indexOf(edges('neighbours')[i]) - i + 4) % 4)
    // Front and left swap, right and back swap.
    expect(next).toEqual([3, 1, 3, 1])
  })
})

describe('practice setup', () => {
  it('joins turns of the same face', () => {
    const joined = (moves: string) => tidy(parseAlgorithm(moves)).map((m) => m.notation).join(' ')
    expect(joined("U U2 R R' U' F")).toBe('U2 F')
    expect(joined("R U U' R'")).toBe('')
    expect(joined('U U R')).toBe('U2 R')
    expect(joined("U U2 R")).toBe("U' R")
  })

  it('sets up a cube that the algorithm solves once the top is lined up', () => {
    const turns = ['', 'U', 'U2', "U'"]
    for (const c of CASES) {
      for (let before = 0; before < 4; before++) {
        for (let after = 0; after < 4; after++) {
          const drill = makeDrill(c, before, after)
          const start = applyAlgorithm(SOLVED, drill.setup)
          expect(turnOver(drill.facelets)).toBe(start)
          const back = (n: number) => turns[(4 - n) % 4]
          expect(applyAlgorithm(start, `${back(after)} ${c.moves} ${back(before)}`.trim())).toBe(SOLVED)
        }
      }
    }
  })
})

describe('choosing what to practise', () => {
  const [a, b, c] = CASES
  const times: CaseTime[] = [a, a, b, b].map((x, i) => ({ case: x.id, ms: x === a ? 9000 : 2000, at: i }))
  const share = (id: string, cases = [a, b]) => {
    let hits = 0
    for (let i = 0; i < 1000; i++) if (pickCase(cases, times, undefined, () => i / 1000).id === id) hits++
    return hits / 1000
  }

  it('prefers slow and new cases, but never drops the fast ones', () => {
    expect(share(a.id)).toBeGreaterThan(0.7)
    expect(share(b.id)).toBeGreaterThan(0.05)
    expect(share(c.id, [a, b, c])).toBeGreaterThan(0.4)
  })

  it('does not repeat a case unless it is the only one', () => {
    for (let i = 0; i < 100; i++) expect(pickCase([a, b], times, a.id, () => i / 100)).toBe(b)
    expect(pickCase([a], times, a.id)).toBe(a)
  })

  it('works out the best and recent times', () => {
    expect(caseStats(times, a.id)).toEqual({ count: 2, best: 9000, recent: 9000 })
    expect(caseStats(times, c.id)).toEqual({ count: 0 })
  })

  it('starts with every case chosen, and remembers when none are', () => {
    expect(parseTrainer(null).chosen).toHaveLength(CASES.length)
    expect(parseTrainer({ chosen: [], times: [{ case: 'nope', ms: 1, at: 1 }] })).toEqual({ chosen: [], times: [] })
  })
})
