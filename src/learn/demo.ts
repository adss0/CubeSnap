import { applyMoveGeometrically, inverseMove } from '../cube/geometry'
import { parseAlgorithm, type Move } from '../cube/moves'
import type { Demo } from './lessons'
import { maskOf } from './pieces'

/** The same cube turned over: yellow on top, green still in front. Only the colours move, not the positions. */
const TURNED_OVER: Record<string, string> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'F', B: 'B' }
export const turnOver = (facelets: string): string => [...facelets].map((face) => TURNED_OVER[face]).join('')

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

export type DemoFrames = {
  moves: Move[]
  /** Facelets and greyed-out mask before the first move and after each one. */
  frames: { facelets: string; mask: string }[]
}

/** Works out every state of a demo. The mask travels with the pieces, so the same pieces stay coloured. */
export const buildDemo = ({ moves: algorithm, fromSolved, show, yellowTop }: Demo): DemoFrames => {
  const moves = parseAlgorithm(algorithm)
  let frame = { facelets: SOLVED, mask: maskOf(show) }
  const turn = (move: Move) => {
    frame = {
      facelets: applyMoveGeometrically(frame.facelets, move),
      mask: applyMoveGeometrically(frame.mask, move),
    }
    return frame
  }
  if (!fromSolved) [...moves].reverse().forEach((move) => turn(inverseMove(move)))
  const frames = [frame, ...moves.map(turn)]
  return { moves, frames: yellowTop ? frames.map((f) => ({ ...f, facelets: turnOver(f.facelets) })) : frames }
}
