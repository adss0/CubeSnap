import { COLORS, STICKER_COUNT, type Color } from './cube/colors'
import type { Segment, SolveMode } from './cube/solution'

export type SavedSolution = { startFacelets: string; mode: SolveMode; segments: Segment[]; step: number }

export type SavedSession = {
  colors: Color[]
  mode: SolveMode
  solution?: SavedSolution
}

export const SESSION_KEY = 'cubesnap:session:v1'

const isColorList = (value: unknown): value is Color[] =>
  Array.isArray(value) && value.length === STICKER_COUNT && value.every((c) => (COLORS as readonly unknown[]).includes(c))

const isMode = (value: unknown): value is SolveMode => value === 'fast' || value === 'beginner'

const isSolution = (value: unknown): value is SavedSolution => {
  if (typeof value !== 'object' || value === null) return false
  const s = value as Partial<SavedSolution>
  return (
    typeof s.startFacelets === 'string' &&
    s.startFacelets.length === STICKER_COUNT &&
    isMode(s.mode) &&
    Array.isArray(s.segments) &&
    s.segments.every((segment) => Array.isArray(segment?.moves)) &&
    typeof s.step === 'number'
  )
}

/** The usable parts of a saved or imported session. */
export const parseSession = (value: unknown): SavedSession | undefined => {
  const data = value as Partial<SavedSession> | null
  if (!isColorList(data?.colors) || !isMode(data.mode)) return undefined
  return { colors: data.colors, mode: data.mode, solution: isSolution(data.solution) ? data.solution : undefined }
}

/** The last cube and solution step, so a reload or an installed app picks up where you left off. */
export const loadSession = (): SavedSession | undefined => {
  try {
    return parseSession(JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null'))
  } catch {
    return undefined
  }
}

export const saveSession = (session: SavedSession) => {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    // Private mode or full storage: the app still works, it just won't remember.
  }
}
