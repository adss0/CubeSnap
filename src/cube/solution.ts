import { STAGE_ORDER, describeSegment, stageInfo } from './beginner'
import { solveBeginnerInWorker, solveFast } from './solver'

export type SolveMode = 'fast' | 'beginner'

/** A run of moves with one purpose, shown together in the stepper. */
export type Segment = {
  /** e.g. "Stage 2 of 7: White corners". */
  title: string
  /** What these moves achieve, e.g. "Insert the white–red–green corner". */
  detail: string
  /** The stage goal, for beginner stages. */
  goal?: string
  /** Why the method works, for beginner stages. */
  explanation?: string
  moves: string[]
}

export const SOLVE_MODE_LABEL: Record<SolveMode, string> = {
  fast: 'Fast',
  beginner: 'Beginner',
}

export const SOLVE_MODE_DETAIL: Record<SolveMode, string> = {
  fast: 'About 20 moves. The shortest route the solver finds.',
  beginner: 'About 150 moves, layer by layer, with every stage explained.',
}

export const SOLVE_MODE_OPTIONS = (['fast', 'beginner'] as const).map((value) => ({ value, label: SOLVE_MODE_LABEL[value] }))

/** Solves a validated facelet string in the chosen mode. An empty list means it is already solved. */
export const solve = async (facelets: string, mode: SolveMode): Promise<Segment[]> => {
  if (mode === 'fast') {
    const moves = (await solveFast(facelets)).trim().split(/\s+/).filter(Boolean)
    if (moves.length === 0) return []
    return [{ title: 'Fast solve', detail: `The shortest route the solver found: ${moves.length} moves.`, moves }]
  }
  const segments = await solveBeginnerInWorker(facelets)
  return segments.map((segment) => {
    const info = stageInfo(segment.stage)
    const number = STAGE_ORDER.indexOf(segment.stage) + 1
    return {
      title: `Stage ${number} of ${STAGE_ORDER.length}: ${info.title}`,
      detail: `${describeSegment(segment)}.`,
      goal: info.goal,
      explanation: info.explanation,
      moves: segment.moves,
    }
  })
}
