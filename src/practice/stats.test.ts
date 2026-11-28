import { describe, expect, it } from 'vitest'
import { averageOf, bestTime, formatTime, type SolveTime } from './stats'

const times = (...ms: number[]): SolveTime[] => ms.map((m, i) => ({ ms: m, scramble: 'R U', at: i }))

describe('practice stats', () => {
  it('formats times', () => {
    expect(formatTime(9870)).toBe('9.87')
    expect(formatTime(83456)).toBe('1:23.45')
    expect(formatTime(60000)).toBe('1:00.00')
    expect(formatTime(undefined)).toBe('–')
  })

  it('averages the last five, dropping best and worst', () => {
    expect(averageOf(times(1000, 10000, 12000, 11000, 13000, 99000), 5)).toBe(12000)
    expect(averageOf(times(1000, 2000), 5)).toBeUndefined()
  })

  it('finds the best time', () => {
    expect(bestTime(times(5000, 3000, 4000))).toBe(3000)
    expect(bestTime([])).toBeUndefined()
  })
})
