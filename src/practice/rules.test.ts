import { describe, expect, it } from 'vitest'
import { inspectionCue, inspectionLabel, inspectionPenalty } from './inspection'
import { parseSessions } from './sessions'
import { averageOf, bestTime, distribution, formatSolve, formatTime, meanTime, parseTimes, resultOf, type Penalty, type SolveTime } from './stats'

const solve = (seconds: number, penalty?: Penalty, at = seconds): SolveTime => ({ ms: seconds * 1000, scramble: 'R', at, penalty })

describe('penalties', () => {
  it('adds two seconds, or removes the result', () => {
    expect(resultOf(solve(10, '+2'))).toBe(12_000)
    expect(formatSolve(solve(10, '+2'))).toBe('12.00+')
    expect(formatSolve(solve(10, 'dnf'))).toBe('DNF')
  })

  it('drops one DNF from an average, and makes the average a DNF with two', () => {
    const one = [solve(10), solve(11), solve(12), solve(13), solve(1, 'dnf')]
    expect(averageOf(one, 5)).toBe(12_000)
    const two = [solve(10), solve(11), solve(12), solve(2, 'dnf'), solve(1, 'dnf')]
    expect(formatTime(averageOf(two, 5))).toBe('DNF')
  })

  it('leaves DNFs out of the best, the mean and the spread', () => {
    const times = [solve(1, 'dnf'), solve(10, '+2'), solve(14)]
    expect(bestTime(times)).toBe(12_000)
    expect(meanTime(times)).toBe(13_000)
    expect(distribution(times).reduce((sum, bin) => sum + bin.count, 0)).toBe(2)
    expect(bestTime([solve(1, 'dnf')])).toBeUndefined()
    expect(distribution([solve(1, 'dnf')])).toEqual([])
  })
})

describe('inspection', () => {
  it('follows the 15 and 17 second limits', () => {
    expect([0, 15_000, 15_001, 17_000, 17_001].map(inspectionPenalty)).toEqual([undefined, undefined, '+2', '+2', 'dnf'])
    expect([0, 1, 14_999, 15_001, 17_001].map(inspectionLabel)).toEqual(['15', '15', '1', '+2', 'DNF'])
    expect([7999, 8000, 12_000, 15_001].map(inspectionCue)).toEqual(['calm', '8', '12', 'late'])
  })
})

describe('saved times', () => {
  it('reads times from before sessions and penalties, and drops broken ones', () => {
    expect(parseTimes([{ ms: 1, scramble: 'R', at: 1 }, { ms: 'x' }, null, { ms: 2, scramble: '', at: 2, penalty: '+9' }])).toEqual([
      { ms: 1, scramble: 'R', at: 1 },
      { ms: 2, scramble: '', at: 2 },
    ])
  })

  it('always has a session to use', () => {
    expect(parseSessions(null).sessions).toHaveLength(1)
    const saved = parseSessions({ sessions: [{ id: 'a', name: 'One-handed' }], current: 'gone' })
    expect(saved.current).toBe('a')
  })
})
