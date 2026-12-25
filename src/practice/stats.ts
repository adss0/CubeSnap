import { MAIN_SESSION } from './sessions'

/** +2 adds two seconds. A solve marked dnf (did not finish) has no time at all. */
export type Penalty = '+2' | 'dnf'

export type SolveTime = {
  /** Time on the clock, before any penalty. */
  ms: number
  scramble: string
  at: number
  penalty?: Penalty
  session?: string
}

export const sessionOf = (time: SolveTime): string => time.session ?? MAIN_SESSION

/** The time that counts. Infinity for a DNF, so it always ranks last. */
export const resultOf = ({ ms, penalty }: SolveTime): number =>
  penalty === 'dnf' ? Infinity : penalty === '+2' ? ms + 2000 : ms

const finishedResults = (times: readonly SolveTime[]) => times.map(resultOf).filter(Number.isFinite)

/**
 * WCA-style average of the last `count` times: drop the best and the worst,
 * then take the mean of the rest. One DNF is dropped as the worst; with two
 * the average is a DNF too (Infinity). Undefined until there are enough times.
 */
export const averageOf = (times: readonly SolveTime[], count: number): number | undefined => {
  if (times.length < count) return undefined
  // Not `a - b`, which is NaN for two DNFs.
  const recent = times.slice(-count).map(resultOf).sort((a, b) => (a === b ? 0 : a < b ? -1 : 1))
  const trimmed = recent.slice(1, -1)
  return trimmed.reduce((sum, ms) => sum + ms, 0) / trimmed.length
}

export const bestTime = (times: readonly SolveTime[]): number | undefined => {
  const results = finishedResults(times)
  return results.length ? Math.min(...results) : undefined
}

/** 83456 → "1:23.45", 9870 → "9.87", Infinity → "DNF". */
export const formatTime = (ms: number | undefined): string => {
  if (ms === undefined) return '–'
  if (ms === Infinity) return 'DNF'
  const hundredths = Math.floor(ms / 10)
  const minutes = Math.floor(hundredths / 6000)
  const seconds = Math.floor((hundredths % 6000) / 100)
  const fraction = String(hundredths % 100).padStart(2, '0')
  return minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}.${fraction}` : `${seconds}.${fraction}`
}

/** One solve as cubers write it: "12.34", "14.34+" with a penalty included, or "DNF". */
export const formatSolve = (time: SolveTime): string => `${formatTime(resultOf(time))}${time.penalty === '+2' ? '+' : ''}`

/** The mean of the solves that were finished. */
export const meanTime = (times: readonly SolveTime[]): number | undefined => {
  const results = finishedResults(times)
  return results.length ? results.reduce((sum, ms) => sum + ms, 0) / results.length : undefined
}

/** The average ending at each solve, e.g. for drawing its trend. Undefined until there are enough times. */
export const rollingAverage = (times: readonly SolveTime[], count: number): (number | undefined)[] =>
  times.map((_, i) => averageOf(times.slice(Math.max(0, i + 1 - count), i + 1), count))

export type TimeBin = { from: number; to: number; count: number }

const BIN_WIDTHS_MS = [500, 1000, 2000, 5000, 10_000, 20_000, 30_000, 60_000, 120_000, 300_000]
const MAX_BINS = 12

/** Groups finished solves into equal bins with round edges. */
export const distribution = (times: readonly SolveTime[]): TimeBin[] => {
  const all = finishedResults(times)
  if (all.length === 0) return []
  const min = Math.min(...all)
  const max = Math.max(...all)
  const fits = (width: number) => Math.floor(max / width) - Math.floor(min / width) + 1 <= MAX_BINS
  const width = BIN_WIDTHS_MS.find(fits) ?? Math.ceil((max - min) / (MAX_BINS - 1))
  const first = Math.floor(min / width)
  const bins = Array.from({ length: Math.floor(max / width) - first + 1 }, (_, i) => ({
    from: (first + i) * width,
    to: (first + i + 1) * width,
    count: 0,
  }))
  for (const ms of all) bins[Math.floor(ms / width) - first].count++
  return bins
}

export type ActivityDay = { date: Date; count: number }

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate())

/** Solves per day for whole weeks (Monday first) up to and including today. */
export const activityByDay = (times: readonly SolveTime[], weeks: number, now = new Date()): ActivityDay[] => {
  const today = startOfDay(now)
  const daysSinceMonday = (today.getDay() + 6) % 7
  const length = (weeks - 1) * 7 + daysSinceMonday + 1
  const counts = new Map<number, number>()
  for (const { at } of times) {
    const day = startOfDay(new Date(at)).getTime()
    counts.set(day, (counts.get(day) ?? 0) + 1)
  }
  return Array.from({ length }, (_, i) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (length - 1 - i))
    return { date, count: counts.get(date.getTime()) ?? 0 }
  })
}

export const TIMES_KEY = 'cubesnap:times:v1'

/** Keeps the usable solves from saved or imported data. */
export const parseTimes = (data: unknown): SolveTime[] =>
  !Array.isArray(data)
    ? []
    : data.flatMap((t): SolveTime[] => {
        if (!Number.isFinite(t?.ms) || typeof t.scramble !== 'string' || !Number.isFinite(t.at)) return []
        const time: SolveTime = { ms: t.ms, scramble: t.scramble, at: t.at }
        if (t.penalty === '+2' || t.penalty === 'dnf') time.penalty = t.penalty
        if (typeof t.session === 'string') time.session = t.session
        return [time]
      })

export const loadTimes = (): SolveTime[] => {
  try {
    return parseTimes(JSON.parse(localStorage.getItem(TIMES_KEY) ?? '[]'))
  } catch {
    return []
  }
}

export const saveTimes = (times: readonly SolveTime[]) => {
  try {
    localStorage.setItem(TIMES_KEY, JSON.stringify(times))
  } catch {
    // Storage unavailable: times last for this visit only.
  }
}
