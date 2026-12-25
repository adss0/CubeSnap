import type { Penalty } from './stats'

/** Competition rules: 15 seconds to look, two more for a +2, and after that the solve does not count. */
const LIMIT_MS = 15_000
const DNF_MS = 17_000

export const inspectionPenalty = (elapsed: number): Penalty | undefined =>
  elapsed <= LIMIT_MS ? undefined : elapsed <= DNF_MS ? '+2' : 'dnf'

/** What the clock shows while inspecting: whole seconds left, then the penalty. */
export const inspectionLabel = (elapsed: number): string => {
  const penalty = inspectionPenalty(elapsed)
  if (penalty) return penalty === 'dnf' ? 'DNF' : penalty
  return String(Math.ceil((LIMIT_MS - elapsed) / 1000))
}

export type InspectionCue = 'calm' | '8' | '12' | 'late'

/** Judges call out at 8 and 12 seconds. */
export const inspectionCue = (elapsed: number): InspectionCue =>
  elapsed > LIMIT_MS ? 'late' : elapsed >= 12_000 ? '12' : elapsed >= 8000 ? '8' : 'calm'
