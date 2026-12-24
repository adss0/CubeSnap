import { applyMoveGeometrically, inverseMove } from '../cube/geometry'
import { parseAlgorithm, type Move } from '../cube/moves'
import type { Demo } from './lessons'
import { maskOf } from './pieces'

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

export type DemoFrames = {
  moves: Move[]
  /** Facelets and greyed-out mask before the first move and after each one. */
  frames: { facelets: string; mask: string }[]
}

/** Works out every state of a demo. The mask travels with the pieces, so the same pieces stay coloured. */
export const buildDemo = ({ moves: algorithm, fromSolved, show }: Demo): DemoFrames => {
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
  return { moves, frames: [frame, ...moves.map(turn)] }
}
