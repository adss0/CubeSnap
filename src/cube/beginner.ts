import { FACES, FACE_COLOR, STICKER_COUNT, type Color, type Face } from './colors'
import { CORNER_FACELETS, EDGE_FACELETS } from './facelets'
import { applyMoveGeometrically } from './geometry'
import { parseMove } from './moves'
import { colorName, inSchemeWords } from './scheme'

/*
 * Layer-by-layer solver, in the app's fixed hold: white (U) on top, green (F) in front.
 * The white layer is built on top, then the middle layer, then the yellow layer on the bottom.
 * Each stage uses the classic beginner algorithms, so the output is something a person
 * could have found by following the method.
 */

export type StageId = 'cross' | 'corners' | 'middle' | 'yellowCross' | 'yellowEdges' | 'yellowCornersPosition' | 'yellowCornersOrient'

export type StageInfo = { title: string; goal: string; explanation: string }

export const STAGES: Record<StageId, StageInfo> = {
  cross: {
    title: 'White cross',
    goal: 'Put the four white edges around the white centre, each matching its side centre.',
    explanation:
      'Edges are placed one at a time. Each edge is brought next to its home and turned in without disturbing the edges already placed. There is no fixed algorithm here: the moves are worked out for your cube.',
  },
  corners: {
    title: 'White corners',
    goal: 'Fill the four white corners so the whole top layer is solved.',
    explanation:
      'Turn the bottom layer until the corner sits right below its home, then repeat the four-move trigger (right face away, bottom away, right face back, bottom back) until the corner pops in with white on top. The trigger only shuffles the bottom layer, so the white layer stays intact.',
  },
  middle: {
    title: 'Middle layer',
    goal: 'Place the four middle-layer edges (the ones with no yellow).',
    explanation:
      'Line the edge up with its side centre in the bottom layer, then use the left or right insertion algorithm. It moves the edge up into the middle layer and puts the white corner it borrows back where it was. An edge that is stuck in the wrong middle slot is first knocked out with the same algorithm.',
  },
  yellowCross: {
    title: 'Yellow cross',
    goal: 'Make a yellow cross on the bottom face (the edges only need yellow facing down).',
    explanation:
      'The algorithm F R U R′ U′ F′, done on the yellow side, flips two yellow edges at a time. From a dot it makes an L, from an L a line, and from a line the cross.',
  },
  yellowEdges: {
    title: 'Yellow edges',
    goal: 'Turn the yellow edges so each one matches its side centre.',
    explanation:
      'Turn the bottom layer to match as many edges as possible, then use the "Sune" algorithm (R U R′ U R U2 R′ on the yellow side) to swap two edges. It keeps the yellow cross and the first two layers.',
  },
  yellowCornersPosition: {
    title: 'Yellow corners: position',
    goal: 'Move each yellow corner to its correct spot (it may still be twisted).',
    explanation:
      'This algorithm cycles three corners and leaves one corner fixed. Hold the correct corner as the fixed one and repeat until all four are in their spots.',
  },
  yellowCornersOrient: {
    title: 'Yellow corners: twist',
    goal: 'Twist the yellow corners so yellow faces down, and the cube is solved.',
    explanation:
      'Repeat the same four-move trigger as the white corners on one corner until its yellow faces down, then turn only the bottom layer to bring the next corner into that spot. The rest of the cube looks scrambled halfway through. Keep going: it fixes itself once every corner is twisted.',
  },
}

const STAGE_ACTION: Record<StageId, string> = {
  cross: 'Place the {piece} edge',
  corners: 'Insert the {piece} corner',
  middle: 'Insert the {piece} edge',
  yellowCross: 'Make the yellow cross on the bottom',
  yellowEdges: 'Match the yellow edges to their centres',
  yellowCornersPosition: 'Move the yellow corners into their spots',
  yellowCornersOrient: 'Twist the yellow corners',
}

/** Stage text in the current colour scheme's words. */
export const stageInfo = (stage: StageId): StageInfo => {
  const info = STAGES[stage]
  return { title: inSchemeWords(info.title), goal: inSchemeWords(info.goal), explanation: inSchemeWords(info.explanation) }
}

/** What a segment achieves, e.g. "Place the white–green edge". */
export const describeSegment = (segment: SolutionSegment): string => {
  const piece = segment.piece?.colors.map(colorName).join('–') ?? ''
  return inSchemeWords(STAGE_ACTION[segment.stage]).replace('{piece}', piece)
}

export const STAGE_ORDER: readonly StageId[] = [
  'cross',
  'corners',
  'middle',
  'yellowCross',
  'yellowEdges',
  'yellowCornersPosition',
  'yellowCornersOrient',
]

export type SolutionSegment = {
  stage: StageId
  /** The piece these moves place, for the first three stages. */
  piece?: { kind: 'edge' | 'corner'; colors: Color[] }
  moves: string[]
}

/* ---------- fast move tables ---------- */

const MOVE_NAMES = FACES.flatMap((face) => [face, `${face}'`, `${face}2`])

/** MOVE_TARGET[move][i] is where the sticker at i ends up after the move. */
const MOVE_TARGET: Record<string, Uint8Array> = Object.fromEntries(
  MOVE_NAMES.map((name) => {
    const ids = Array.from({ length: STICKER_COUNT }, (_, i) => String.fromCharCode(48 + i)).join('')
    const moved = applyMoveGeometrically(ids, parseMove(name))
    const target = new Uint8Array(STICKER_COUNT)
    for (let j = 0; j < STICKER_COUNT; j++) target[moved.charCodeAt(j) - 48] = j
    return [name, target]
  }),
)

/** A cube state: the face (0–5) whose colour each of the 54 stickers shows. */
type State = Uint8Array

const homeFace = (sticker: number) => Math.floor(sticker / 9)

const applyMove = (state: State, move: string): State => {
  const target = MOVE_TARGET[move]
  const next = new Uint8Array(STICKER_COUNT)
  for (let i = 0; i < STICKER_COUNT; i++) next[target[i]] = state[i]
  return next
}

const applyMoves = (state: State, moves: readonly string[]): State => moves.reduce(applyMove, state)

/* ---------- algorithm frames ---------- */

const split = (algorithm: string) => algorithm.split(' ').filter(Boolean)

type FaceMap = Record<Face, Face>

const mapMoves = (moves: readonly string[], map: FaceMap) => moves.map((m) => map[m[0] as Face] + m.slice(1))

/** Looking at a different side as the front: 0 = F, 1 = R, 2 = B, 3 = L. */
const Y_FRAMES: readonly FaceMap[] = [0, 1, 2, 3].map((k) => {
  const ring: Face[] = ['F', 'R', 'B', 'L']
  const map = { U: 'U', D: 'D' } as FaceMap
  ring.forEach((face, i) => (map[face] = ring[(i + k) % 4]))
  return map
})

/** Flips an algorithm written with yellow on top so it runs on the yellow (bottom) face. */
const FLIP: FaceMap = { U: 'D', D: 'U', F: 'B', B: 'F', R: 'R', L: 'L' }

const inFrame = (algorithm: string, frame: number) => mapMoves(split(algorithm), Y_FRAMES[frame])
const onYellowSide = (algorithm: string, frame: number) =>
  mapMoves(mapMoves(split(algorithm), FLIP), Y_FRAMES[frame])

/* ---------- pieces ---------- */

const cornerColours = (k: number) => CORNER_FACELETS[k].map(homeFace)
const edgeColours = (k: number) => EDGE_FACELETS[k].map(homeFace)

const isSolved = (state: State, stickers: readonly number[]) => stickers.every((i) => state[i] === homeFace(i))

/** Finds where corner k is: its slot and how far it is twisted. */
const findCorner = (state: State, k: number) => {
  const want = cornerColours(k)
  for (let slot = 0; slot < 8; slot++) {
    const f = CORNER_FACELETS[slot]
    for (let twist = 0; twist < 3; twist++) {
      if ([0, 1, 2].every((n) => state[f[(n + twist) % 3]] === want[n])) return { slot, twist }
    }
  }
  throw new Error(`Corner ${k} is missing`)
}

/** Finds where edge k is: its slot and whether it is flipped. */
const findEdge = (state: State, k: number) => {
  const want = edgeColours(k)
  for (let slot = 0; slot < 12; slot++) {
    const [a, b] = EDGE_FACELETS[slot]
    if (state[a] === want[0] && state[b] === want[1]) return { slot, flip: 0 }
    if (state[a] === want[1] && state[b] === want[0]) return { slot, flip: 1 }
  }
  throw new Error(`Edge ${k} is missing`)
}

const pieceColors = (faces: readonly number[]): Color[] => faces.map((f) => FACE_COLOR[FACES[f]])

/* ---------- stage 1: cross (iterative-deepening search) ---------- */

const CROSS_EDGES = [1, 0, 3, 2] // UF, UR, UB, UL
const OPPOSITE: Record<Face, Face> = { U: 'D', D: 'U', R: 'L', L: 'R', F: 'B', B: 'F' }

/** Distance (in moves) for a single sticker to get from any position back home. */
const stickerDistance = (home: number): Int8Array => {
  const dist = new Int8Array(STICKER_COUNT).fill(-1)
  dist[home] = 0
  let frontier = [home]
  for (let d = 1; frontier.length; d++) {
    const next: number[] = []
    for (const pos of frontier) {
      for (const move of MOVE_NAMES) {
        const to = MOVE_TARGET[move][pos]
        if (dist[to] === -1) {
          dist[to] = d
          next.push(to)
        }
      }
    }
    frontier = next
  }
  return dist
}

const CROSS_DISTANCE = new Map(CROSS_EDGES.map((k) => [EDGE_FACELETS[k][0], stickerDistance(EDGE_FACELETS[k][0])]))

/** Shortest moves that bring every tracked sticker home. */
const searchStickers = (positions: number[], homes: number[], maxDepth = 9): string[] | undefined => {
  const tables = homes.map((h) => CROSS_DISTANCE.get(h)!)
  const path: string[] = []
  const heuristic = (pos: number[]) => Math.max(...pos.map((p, i) => tables[i][p]))
  const dfs = (pos: number[], depth: number, last?: Face): boolean => {
    const h = heuristic(pos)
    if (h === 0) return true
    if (h > depth) return false
    for (const move of MOVE_NAMES) {
      const face = move[0] as Face
      if (face === last) continue
      if (last && OPPOSITE[last] === face && FACES.indexOf(face) < FACES.indexOf(last)) continue
      path.push(move)
      if (dfs(pos.map((p) => MOVE_TARGET[move][p]), depth - 1, face)) return true
      path.pop()
    }
    return false
  }
  for (let depth = 0; depth <= maxDepth; depth++) {
    if (dfs(positions, depth)) return path
  }
  return undefined
}

const solveCross = (state: State): { state: State; segments: SolutionSegment[] } => {
  const segments: SolutionSegment[] = []
  const placed: number[] = []
  let remaining = [...CROSS_EDGES]
  while (remaining.length) {
    let best: { edge: number; moves: string[] } | undefined
    for (const edge of remaining) {
      const tracked = [...placed, edge]
      const homes = tracked.map((k) => EDGE_FACELETS[k][0])
      const positions = tracked.map((k) => {
        const { slot, flip } = findEdge(state, k)
        return EDGE_FACELETS[slot][flip]
      })
      const moves = searchStickers(positions, homes)
      if (moves && (!best || moves.length < best.moves.length)) best = { edge, moves }
    }
    if (!best) throw new Error('Could not build the white cross')
    state = applyMoves(state, best.moves)
    placed.push(best.edge)
    remaining = remaining.filter((k) => k !== best.edge)
    segments.push({ stage: 'cross', piece: { kind: 'edge', colors: pieceColors(edgeColours(best.edge)) }, moves: best.moves })
  }
  return { state, segments }
}

/* ---------- stage 2: white corners (deterministic method) ---------- */

const U_CORNERS = [0, 1, 2, 3] // URF, UFL, ULB, UBR
/** The side to look at so the corner slot is at the front-right. */
const CORNER_FRAME = [0, 3, 2, 1]
/** The bottom slot directly below each top slot. */
const BELOW = [4, 5, 6, 7]
const TRIGGER = "R' D' R D"

const solveCorner = (state: State, corner: number): string[] => {
  const moves: string[] = []
  const run = (ms: string[]) => {
    moves.push(...ms)
    state = applyMoves(state, ms)
  }
  const where = findCorner(state, corner)
  if (where.slot < 4 && where.slot !== corner) run(inFrame(TRIGGER, CORNER_FRAME[where.slot]))
  if (findCorner(state, corner).slot >= 4) {
    const setup = ['', 'D', 'D2', "D'"].find((d) => findCorner(applyMoves(state, split(d)), corner).slot === BELOW[corner])
    if (setup === undefined) throw new Error('Could not line up a white corner')
    run(split(setup))
  }
  for (let n = 0; n < 6 && !isSolved(state, CORNER_FACELETS[corner]); n++) run(inFrame(TRIGGER, CORNER_FRAME[corner]))
  if (!isSolved(state, CORNER_FACELETS[corner])) throw new Error('Could not insert a white corner')
  return moves
}

const solveCorners = (state: State) => {
  const segments: SolutionSegment[] = []
  let remaining = [...U_CORNERS]
  while (remaining.length) {
    const options = remaining.map((corner) => ({ corner, moves: solveCorner(state, corner) }))
    const best = options.reduce((a, b) => (b.moves.length < a.moves.length ? b : a))
    state = applyMoves(state, best.moves)
    remaining = remaining.filter((c) => c !== best.corner)
    segments.push({ stage: 'corners', piece: { kind: 'corner', colors: pieceColors(cornerColours(best.corner)) }, moves: best.moves })
  }
  return { state, segments }
}

/* ---------- macro search for the later stages ---------- */

type Macro = string[]

/** Breadth-first search over sequences of whole algorithms. */
const searchMacros = (
  state: State,
  macros: readonly Macro[],
  goal: (s: State) => boolean,
  maxDepth: number,
): string[] | undefined => {
  let frontier: { state: State; moves: string[]; last: number }[] = [{ state, moves: [], last: -1 }]
  if (goal(state)) return []
  for (let depth = 1; depth <= maxDepth; depth++) {
    const next: typeof frontier = []
    let best: string[] | undefined
    for (const node of frontier) {
      macros.forEach((macro, index) => {
        if (index === node.last) return
        const moved = applyMoves(node.state, macro)
        const moves = [...node.moves, ...macro]
        if (goal(moved)) {
          if (!best || moves.length < best.length) best = moves
        } else next.push({ state: moved, moves, last: index })
      })
    }
    if (best) return best
    frontier = next
  }
  return undefined
}

const TOP_LAYER = [...[0, 1, 2, 3].flatMap((k) => CORNER_FACELETS[k]), ...CROSS_EDGES.flatMap((k) => EDGE_FACELETS[k])]
const MIDDLE_EDGES = [8, 9, 10, 11] // FR, FL, BL, BR
const D_EDGES = [4, 5, 6, 7]
const D_CORNERS = [4, 5, 6, 7]
const BOTTOM_TURNS: Macro[] = [['D'], ['D2'], ["D'"]]

const withBottomSetups = (algorithms: Macro[]): Macro[] =>
  [[], ...BOTTOM_TURNS].flatMap((setup) => algorithms.map((alg) => [...setup, ...alg]))

/* ---------- stage 3: middle layer ---------- */

const RIGHT_INSERT = "U R U' R' U' F' U F"
const LEFT_INSERT = "U' L' U L U F U' F'"
const INSERTS: Macro[] = [0, 1, 2, 3].flatMap((frame) => [onYellowSide(RIGHT_INSERT, frame), onYellowSide(LEFT_INSERT, frame)])

const solveMiddle = (state: State) => {
  const segments: SolutionSegment[] = []
  const placed: number[] = []
  let remaining = [...MIDDLE_EDGES]
  const keep = (s: State, edges: number[]) => isSolved(s, TOP_LAYER) && edges.every((k) => isSolved(s, EDGE_FACELETS[k]))
  while (remaining.length) {
    let best: { edge: number; moves: string[] } | undefined
    for (const edge of remaining) {
      const goal = (s: State) => keep(s, [...placed, edge])
      const moves = searchMacros(state, withBottomSetups(INSERTS), goal, 2)
      if (moves && (!best || moves.length < best.moves.length)) best = { edge, moves }
    }
    if (!best) throw new Error('Could not solve the middle layer')
    state = applyMoves(state, best.moves)
    placed.push(best.edge)
    remaining = remaining.filter((k) => k !== best.edge)
    segments.push({ stage: 'middle', piece: { kind: 'edge', colors: pieceColors(edgeColours(best.edge)) }, moves: best.moves })
  }
  return { state, segments }
}

/* ---------- stage 4–7: yellow layer ---------- */

const FIRST_TWO_LAYERS = [...TOP_LAYER, ...MIDDLE_EDGES.flatMap((k) => EDGE_FACELETS[k])]
const D_FACE = 3

const yellowEdgesUp = (s: State) => D_EDGES.every((k) => s[EDGE_FACELETS[k][0]] === D_FACE)
const yellowEdgesSolved = (s: State) => D_EDGES.every((k) => isSolved(s, EDGE_FACELETS[k]))
const cornerInPlace = (s: State, k: number) => findCorner(s, k).slot === k

const solveYellowCross = (state: State) => {
  const algorithms = [0, 1, 2, 3].map((frame) => onYellowSide("F R U R' U' F'", frame))
  const moves = searchMacros(state, algorithms, (s) => isSolved(s, FIRST_TWO_LAYERS) && yellowEdgesUp(s), 3)
  if (!moves) throw new Error('Could not make the yellow cross')
  return moves
}

const solveYellowEdges = (state: State) => {
  const sune = [0, 1, 2, 3].map((frame) => onYellowSide("R U R' U R U2 R'", frame))
  const moves = searchMacros(
    state,
    [...BOTTOM_TURNS, ...sune],
    (s) => isSolved(s, FIRST_TWO_LAYERS) && yellowEdgesSolved(s),
    5,
  )
  if (!moves) throw new Error('Could not match the yellow edges')
  return moves
}

const solveYellowCornerPositions = (state: State) => {
  const cycle = [0, 1, 2, 3].map((frame) => onYellowSide("U R U' L' U R' U' L", frame))
  const moves = searchMacros(
    state,
    cycle,
    (s) => isSolved(s, FIRST_TWO_LAYERS) && yellowEdgesSolved(s) && D_CORNERS.every((k) => cornerInPlace(s, k)),
    3,
  )
  if (!moves) throw new Error('Could not position the yellow corners')
  return moves
}

/** The corner that the twisting trigger works on (front-right when yellow is held on top). */
const WORK_CORNER = 7 // DRB in the app's hold

const solveYellowCornerTwists = (state: State) => {
  const trigger = onYellowSide("R' D' R D", 0)
  const turn = onYellowSide('U', 0)
  const moves: string[] = []
  for (let n = 0; n < 4; n++) {
    for (let guard = 0; guard < 6 && state[CORNER_FACELETS[WORK_CORNER][0]] !== D_FACE; guard++) {
      moves.push(...trigger)
      state = applyMoves(state, trigger)
    }
    moves.push(...turn)
    state = applyMoves(state, turn)
  }
  const finish = ['', 'D', 'D2', "D'"].find((d) => applyMoves(state, split(d)).every((f, i) => f === homeFace(i)))
  if (finish === undefined) throw new Error('Could not finish the yellow corners')
  return [...moves, ...split(finish)]
}

/* ---------- putting it together ---------- */

const AMOUNT: Record<string, number> = { '': 1, '2': 2, "'": 3 }
const SUFFIX = ['', '', '2', "'"]

/** Merges neighbouring turns of the same face, e.g. D D → D2 and D D' → nothing. */
export const simplifyMoves = (moves: readonly string[]): string[] => {
  const out: string[] = []
  for (const move of moves) {
    const last = out[out.length - 1]
    if (last && last[0] === move[0]) {
      out.pop()
      const total = (AMOUNT[last.slice(1)] + AMOUNT[move.slice(1)]) % 4
      if (total !== 0) out.push(move[0] + SUFFIX[total])
    } else out.push(move)
  }
  return out
}

const toState = (facelets: string): State => {
  const state = new Uint8Array(STICKER_COUNT)
  for (let i = 0; i < STICKER_COUNT; i++) state[i] = FACES.indexOf(facelets[i] as Face)
  return state
}

/** Solves a valid facelet string with the layer-by-layer method, stage by stage. */
export const solveBeginner = (facelets: string): SolutionSegment[] => {
  let state = toState(facelets)
  const segments: SolutionSegment[] = []
  const add = (list: SolutionSegment[]) => segments.push(...list)
  const addMoves = (stage: StageId, moves: string[]) => {
    segments.push({ stage, moves })
    state = applyMoves(state, moves)
  }

  const cross = solveCross(state)
  add(cross.segments)
  const corners = solveCorners(cross.state)
  add(corners.segments)
  const middle = solveMiddle(corners.state)
  add(middle.segments)
  state = middle.state
  addMoves('yellowCross', solveYellowCross(state))
  addMoves('yellowEdges', solveYellowEdges(state))
  addMoves('yellowCornersPosition', solveYellowCornerPositions(state))
  addMoves('yellowCornersOrient', solveYellowCornerTwists(state))

  return segments
    .map((segment) => ({ ...segment, moves: simplifyMoves(segment.moves) }))
    .filter((segment) => segment.moves.length > 0)
}
