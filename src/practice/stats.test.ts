import { describe, expect, it } from 'vitest'
import { axisTicks } from './axis'
import { activityByDay, averageOf, bestTime, distribution, formatTime, rollingAverage, type SolveTime } from './stats'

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

const solves = (...seconds: number[]): SolveTime[] => seconds.map((s, i) => ({ ms: s * 1000, scramble: 'R', at: i }))

describe('chart data', () => {
  it('starts the rolling average once there are enough solves', () => {
    expect(rollingAverage(solves(10, 12, 14, 16, 18, 8), 5)).toEqual([undefined, undefined, undefined, undefined, 14000, 14000])
  })

  it('counts every solve once in the distribution', () => {
    const times = solves(9.99, 10, 10.4, 15, 31.2)
    const bins = distribution(times)
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(times.length)
    expect(bins.length).toBeLessThanOrEqual(12)
    expect(distribution([])).toEqual([])
    expect(distribution(solves(10, 9000)).reduce((sum, bin) => sum + bin.count, 0)).toBe(2)
  })

  it('groups activity by local day and ends today', () => {
    const now = new Date(2026, 11, 24, 15)
    const at = new Date(2026, 11, 24, 0, 5).getTime()
    const yesterday = new Date(2026, 11, 23, 23, 55).getTime()
    const days = activityByDay([{ ms: 1, scramble: '', at }, { ms: 1, scramble: '', at: yesterday }], 2, now)
    expect(days.at(-1)).toEqual({ date: new Date(2026, 11, 24), count: 1 })
    expect(days.at(-2)?.count).toBe(1)
    expect(days[0].date.getDay()).toBe(1)
  })

  it('picks round axis values that cover the data', () => {
    for (const [low, high] of [[9000, 9000], [12_340, 48_900], [600, 700_000], [1_000_000, 9_000_000]]) {
      const { ticks, min, max } = axisTicks(low, high)
      expect(min).toBeLessThanOrEqual(low)
      expect(max).toBeGreaterThanOrEqual(high)
      expect(ticks.length).toBeLessThanOrEqual(6)
      expect(max).toBeGreaterThan(min)
    }
  })
})
