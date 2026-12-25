import { CENTRES, CORNERS, EDGES, MIDDLE_EDGES, cornersOn, edgesOn, stickersOf } from '../learn/pieces'

/**
 * Two-look last layer, held with yellow on top. Every algorithm uses face turns
 * only, so it can be shown and followed with the same six letters as the rest of
 * the app.
 */
export type AlgCase = {
  id: string
  name: string
  /** What to look for. */
  look: string
  moves: string
}

export type CaseGroup = {
  id: string
  title: string
  goal: string
  /** Stickers that matter for telling these cases apart, as positions on a solved cube. The rest are greyed out. */
  show: readonly number[]
  cases: readonly AlgCase[]
}

const FIRST_TWO_LAYERS = [...CENTRES, ...MIDDLE_EDGES, ...edgesOn('D'), ...cornersOn('D')]
const TOP_EDGES = stickersOf('U', edgesOn('U'))
const TOP_CORNERS = stickersOf('U', cornersOn('U'))

export const GROUPS: readonly CaseGroup[] = [
  {
    id: 'cross',
    title: 'Yellow cross',
    goal: 'Turn the top edges so yellow faces up.',
    show: [...FIRST_TWO_LAYERS, ...TOP_EDGES],
    cases: [
      { id: 'line', name: 'Line', look: 'Two yellow edges in a straight line. Hold the line from left to right.', moves: "F R U R' U' F'" },
      { id: 'corner', name: 'L shape', look: 'Two yellow edges next to each other. Hold them at the back and left.', moves: "F U R U' R' F'" },
      { id: 'dot', name: 'Dot', look: 'No yellow edges, only the centre. Any side can face you.', moves: "F R U R' U' F' B U L U' L' B'" },
    ],
  },
  {
    id: 'corners-up',
    title: 'Yellow face',
    goal: 'Twist the corners so the whole top is yellow.',
    show: [...FIRST_TWO_LAYERS, ...TOP_EDGES, ...TOP_CORNERS],
    cases: [
      { id: 'sune', name: 'Sune', look: 'One yellow corner on top. Hold it at the front left, with yellow facing you at the front right.', moves: "R U R' U R U2 R'" },
      { id: 'antisune', name: 'Antisune', look: 'One yellow corner on top. Hold it at the back right, with yellow facing you at the front left.', moves: "R U2 R' U' R U' R'" },
      { id: 'h', name: 'H', look: 'No yellow corners on top. Hold the two yellow pairs on the left and right.', moves: "R U R' U R U' R' U R U2 R'" },
      { id: 'pi', name: 'Pi', look: 'No yellow corners on top, and one yellow pair on a side. Hold that pair on the left.', moves: "R U2 R2 U' R2 U' R2 U2 R" },
      { id: 'headlights', name: 'Headlights', look: 'Two yellow corners next to each other. Hold them at the front, so the other two face away from you.', moves: "R2 D' R U2 R' D R U2 R" },
      { id: 't', name: 'T', look: 'Two yellow corners next to each other. Hold them on the right, so the other two face the front and back.', moves: "L F R' F' L' F R F'" },
      { id: 'bowtie', name: 'Bowtie', look: 'Two yellow corners diagonally opposite. Hold them at the front left and back right, with yellow facing you at the front right.', moves: "F' L F R' F' L' F R" },
    ],
  },
  {
    id: 'corners-home',
    title: 'Corners home',
    goal: 'Swap corners so each sits between its own colours.',
    show: [...FIRST_TWO_LAYERS, ...TOP_EDGES, ...CORNERS],
    cases: [
      { id: 'adjacent', name: 'Side swap', look: 'One side has two corners of the same colour. Hold that pair on the left.', moves: "R U R' U' R' F R2 U' R' U' R U R' F'" },
      { id: 'diagonal', name: 'Diagonal swap', look: 'No side has a matching pair of corners. Any side can face you.', moves: "F R U' R' U' R U R' F' R U R' U' R' F R F'" },
    ],
  },
  {
    id: 'edges-home',
    title: 'Edges home',
    goal: 'Move the last edges into place to finish.',
    show: [...CENTRES, ...EDGES, ...CORNERS],
    cases: [
      { id: 'ua', name: 'Three edges, anticlockwise', look: 'One side is finished. Hold it at the back. The other three edges move round anticlockwise.', moves: "R U' R U R U R U' R' U' R2" },
      { id: 'ub', name: 'Three edges, clockwise', look: 'One side is finished. Hold it at the back. The other three edges move round clockwise.', moves: "R2 U R U R' U' R' U' R' U R'" },
      { id: 'opposite', name: 'Opposite swap', look: 'Each edge belongs on the side straight across. Any side can face you.', moves: 'R2 L2 D R2 L2 U2 R2 L2 D R2 L2' },
      { id: 'neighbours', name: 'Neighbour swap', look: 'Edges swap in two pairs of neighbours. Hold it so the front and left edges swap.', moves: "R' U' R U' R U R U' R' U R U R2 U' R' U2" },
    ],
  },
]

export const CASES: readonly AlgCase[] = GROUPS.flatMap((group) => group.cases)
export const findCase = (id: string | undefined) => CASES.find((c) => c.id === id)
export const groupOf = (algCase: AlgCase): CaseGroup => GROUPS.find((group) => group.cases.includes(algCase))!
