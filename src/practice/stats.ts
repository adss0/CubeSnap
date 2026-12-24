export type SolveTime = { ms: number; scramble: string; at: number }

/**
 * WCA-style average of the last `count` times: drop the best and the worst,
 * then take the mean of the rest. Undefined until there are enough times.
 */
export const averageOf = (times: readonly SolveTime[], count: number): number | undefined => {
  if (times.length < count) return undefined
  const recent = times.slice(-count).map((t) => t.ms).sort((a, b) => a - b)
  const trimmed = recent.slice(1, -1)
  return trimmed.reduce((sum, ms) => sum + ms, 0) / trimmed.length
}

export const bestTime = (times: readonly SolveTime[]): number | undefined =>
  times.length ? Math.min(...times.map((t) => t.ms)) : undefined

/** 83456 → "1:23.45", 9870 → "9.87". */
export const formatTime = (ms: number | undefined): string => {
  if (ms === undefined) return '–'
  const hundredths = Math.floor(ms / 10)
  const minutes = Math.floor(hundredths / 6000)
  const seconds = Math.floor((hundredths % 6000) / 100)
  const fraction = String(hundredths % 100).padStart(2, '0')
  return minutes > 0 ? `${minutes}:${String(seconds).padStart(2, '0')}.${fraction}` : `${seconds}.${fraction}`
}

export const meanTime = (times: readonly SolveTime[]): number | undefined =>
  times.length ? times.reduce((sum, t) => sum + t.ms, 0) / times.length : undefined

/** The average ending at each solve, e.g. for drawing its trend. Undefined until there are enough times. */
export const rollingAverage = (times: readonly SolveTime[], count: number): (number | undefined)[] =>
  times.map((_, i) => averageOf(times.slice(Math.max(0, i + 1 - count), i + 1), count))

export type TimeBin = { from: number; to: number; count: number }

const BIN_WIDTHS_MS = [500, 1000, 2000, 5000, 10_000, 20_000, 30_000, 60_000, 120_000, 300_000]
const MAX_BINS = 12

/** Groups times into equal bins with round edges. */
export const distribution = (times: readonly SolveTime[]): TimeBin[] => {
  if (times.length === 0) return []
  const all = times.map((t) => t.ms)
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

const KEY = 'cubesnap:times:v1'

export const loadTimes = (): SolveTime[] => {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(data)
      ? data.filter((t): t is SolveTime => typeof t?.ms === 'number' && typeof t?.scramble === 'string' && typeof t?.at === 'number')
      : []
  } catch {
    return []
  }
}

export const saveTimes = (times: readonly SolveTime[]) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(times))
  } catch {
    // Storage unavailable: times last for this visit only.
  }
}
