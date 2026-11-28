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
