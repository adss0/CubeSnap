import { applyMoveGeometrically, inverseMove } from '../cube/geometry'
import { parseAlgorithm, type Move } from '../cube/moves'
import { buildDemo, turnOver, type DemoFrames } from '../learn/demo'
import { maskOf } from '../learn/pieces'
import { groupOf, type AlgCase } from './cases'

const SOLVED = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'
const QUARTERS = { clockwise: 1, half: 2, anticlockwise: 3 } as const
const SUFFIX = ['', '', '2', "'"]

/** Joins turns of the same face that follow each other: U U2 becomes U′, and U U′ disappears. */
export const tidy = (moves: readonly Move[]): Move[] => {
  const result: Move[] = []
  for (const move of moves) {
    const last = result.at(-1)
    if (last?.face !== move.face) {
      result.push(move)
      continue
    }
    result.pop()
    const quarters = (QUARTERS[last.turn] + QUARTERS[move.turn]) % 4
    if (quarters > 0) result.push(...parseAlgorithm(`${move.face}${SUFFIX[quarters]}`))
  }
  return result
}

const topTurn = (quarters: number) => (quarters % 4 ? parseAlgorithm(`U${SUFFIX[quarters % 4]}`) : [])

export type Drill = {
  algCase: AlgCase
  /** Moves that set the case up on a solved cube held with yellow on top. */
  setup: string
  /** What the cube then looks like, and which stickers matter. */
  facelets: string
  mask: string
}

/**
 * Sets a case up for practice. The top layer gets a turn before and after, given
 * in quarters, so the same case shows up in different colours and from different sides.
 */
export const makeDrill = (algCase: AlgCase, before: number, after: number): Drill => {
  const undo = [...parseAlgorithm(algCase.moves)].reverse().map(inverseMove)
  const setup = tidy([...topTurn(before), ...undo, ...topTurn(after)])
  return {
    algCase,
    setup: setup.map((move) => move.notation).join(' '),
    facelets: turnOver(setup.reduce(applyMoveGeometrically, SOLVED)),
    mask: setup.reduce(applyMoveGeometrically, maskOf(groupOf(algCase).show)),
  }
}

export const caseDemo = (algCase: AlgCase) => ({ moves: algCase.moves, show: groupOf(algCase).show, yellowTop: true })

/** The cube just before the algorithm. */
export const caseStart = (algCase: AlgCase): DemoFrames['frames'][number] => buildDemo(caseDemo(algCase)).frames[0]
