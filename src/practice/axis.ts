const STEPS_MS = [500, 1000, 2000, 5000, 10_000, 15_000, 30_000, 60_000, 120_000, 300_000, 600_000]
const MAX_TICKS = 5

/** Round axis values that cover a range of times, with at most five lines. */
export const axisTicks = (low: number, high: number): { ticks: number[]; min: number; max: number } => {
  const bounds = (step: number) => {
    const min = Math.floor(low / step) * step
    return { min, max: Math.max(min + step, Math.ceil(high / step) * step) }
  }
  const step =
    STEPS_MS.find((s) => {
      const { min, max } = bounds(s)
      return (max - min) / s < MAX_TICKS
    }) ?? Math.ceil(high / 600_000 / (MAX_TICKS - 1)) * 600_000
  const { min, max } = bounds(step)
  return { min, max, ticks: Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => min + i * step) }
}
