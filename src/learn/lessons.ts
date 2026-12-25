import type { CameraView } from '../components/cubeScene'
import { CENTRES, CORNERS, EDGES, MIDDLE_EDGES, cornersOn, edgesOn, piece, stickersOf } from './pieces'

export type Demo = {
  /** Moves to play. By default the cube starts so that these moves finish the job. */
  moves: string
  /** Start from a solved cube instead, to show what moves do. */
  fromSolved?: boolean
  /** Stickers that stay coloured, as positions on a solved cube. The rest are greyed out. */
  show: readonly number[]
  view?: CameraView
  /** Hold the cube with yellow on top and green in front, as the algorithm trainer does. */
  yellowTop?: boolean
}

export type LessonStep = { title: string; text: string; demo: Demo }

export type Lesson = {
  id: string
  title: string
  summary: string
  steps: readonly LessonStep[]
  /** Stickers in place once this lesson is done, for its picture. */
  done: readonly number[]
  /** Draw the bottom face for its picture, for lessons about the last layer. */
  lastLayer?: boolean
}

const WHITE_LAYER = [...edgesOn('U'), ...cornersOn('U')]
const TWO_LAYERS = [...WHITE_LAYER, ...MIDDLE_EDGES]
const YELLOW_EDGE_TOPS = stickersOf('D', edgesOn('D'))
const EVERYTHING = [...CENTRES, ...EDGES, ...CORNERS]

const CORNER_TRIGGER = "R' D' R D"
const YELLOW_CROSS = "F L D L' D' F'"
const YELLOW_CROSS_FROM_BEHIND = "B R D R' D' B'"
const TWIST = "F' U' F U"

const repeat = (algorithm: string, times: number) => Array<string>(times).fill(algorithm).join(' ')

/**
 * The same seven stages as beginner mode, in the app's fixed hold (white on top),
 * plus an introduction. Text uses the standard colour names and is reworded for
 * custom colours when shown.
 */
export const LESSONS: readonly Lesson[] = [
  {
    id: 'understanding',
    title: 'Understanding the cube',
    summary: 'Three kinds of pieces and how moves are written.',
    done: CENTRES,
    steps: [
      {
        title: 'Centres stay put',
        text: 'Each face has one centre. Turn any layer and the centres keep their places, so a centre tells you what colour its whole face will be.',
        demo: { moves: "R U F' L", fromSolved: true, show: CENTRES },
      },
      {
        title: 'Edges have two colours',
        text: 'There are twelve edges. An edge is home when both of its colours match the centres beside it, not just one.',
        demo: { moves: 'R U', fromSolved: true, show: [...CENTRES, ...EDGES] },
      },
      {
        title: 'Corners have three colours',
        text: 'There are eight corners. Corners only ever swap with corners, and edges with edges. So you solve pieces, not single stickers.',
        demo: { moves: 'R U', fromSolved: true, show: [...CENTRES, ...CORNERS] },
      },
      {
        title: 'Reading moves',
        text: 'A letter names a face: Right, Left, Up, Down, Front, Back. On its own it means a quarter turn clockwise, as if you were looking straight at that face. This is R, then U.',
        demo: { moves: 'R U', fromSolved: true, show: EVERYTHING },
      },
      {
        title: 'Primes and doubles',
        text: 'A mark after the letter reverses the turn, so R′ undoes R. A 2 means a half turn, and either direction works. This is R, R′, then U2.',
        demo: { moves: "R R' U2", fromSolved: true, show: EVERYTHING },
      },
    ],
  },
  {
    id: 'cross',
    title: 'White cross',
    summary: 'Four white edges around the white centre.',
    done: [...CENTRES, ...edgesOn('U')],
    steps: [
      {
        title: 'White facing down',
        text: 'Find a white edge in the bottom layer. Turn the bottom until its side colour is under the matching centre, then give that side a half turn.',
        demo: { moves: 'F2', show: [...CENTRES, ...edgesOn('U')] },
      },
      {
        title: 'White facing sideways',
        text: 'If white faces outwards, a half turn would put the edge in flipped. Move it to the next side first, then turn it up from there. The last move puts the right side back.',
        demo: { moves: "D R F' R'", show: [...CENTRES, ...edgesOn('U')] },
      },
      {
        title: 'Stuck in the middle layer',
        text: 'An edge beside its own centre goes up with one turn of that side. Any other white edge can be turned down to the bottom layer and handled from there.',
        demo: { moves: "F'", show: [...CENTRES, ...edgesOn('U')] },
      },
    ],
  },
  {
    id: 'corners',
    title: 'White corners',
    summary: 'One short pattern finishes the first layer.',
    done: [...CENTRES, ...WHITE_LAYER],
    steps: [
      {
        title: 'Four moves to remember',
        text: 'Turn the bottom until the corner sits right below its home. Then do R′ D′ R D. With white facing right, once is enough.',
        demo: { moves: CORNER_TRIGGER, show: [...CENTRES, ...WHITE_LAYER] },
      },
      {
        title: 'Repeat until it fits',
        text: 'With white facing down, the same four moves work three times over. Keep repeating until the corner drops in with white on top.',
        demo: { moves: repeat(CORNER_TRIGGER, 3), show: [...CENTRES, ...edgesOn('U'), ...piece('URF')] },
      },
      {
        title: 'Right place, wrong way round',
        text: 'If a corner is home but twisted, do the same four moves. The corner leaves, turns and comes back.',
        demo: { moves: repeat(CORNER_TRIGGER, 2), show: [...CENTRES, ...edgesOn('U'), ...piece('URF')] },
      },
    ],
  },
  {
    id: 'middle',
    title: 'Middle layer',
    summary: 'Slot in the four edges that have no yellow.',
    done: [...CENTRES, ...TWO_LAYERS],
    steps: [
      {
        title: 'Slot it to the right',
        text: 'We are looking from below now. Find a bottom edge with no yellow and match its side colour to a centre. If its other colour belongs on the right, turn the bottom away from there first, then slot it in.',
        demo: { moves: "D' R' D R D F D' F'", show: [...CENTRES, ...piece('FR'), ...piece('URF')], view: 'below' },
      },
      {
        title: 'Slot it to the left',
        text: 'If its other colour belongs on the left, do the mirror image. A white corner comes out for a moment and goes back in together with the edge.',
        demo: { moves: "D L D' L' D' F' D F", show: [...CENTRES, ...piece('FL'), ...piece('UFL')], view: 'below' },
      },
    ],
  },
  {
    id: 'yellow-cross',
    title: 'Yellow cross',
    summary: 'Turn the last four edges so yellow faces out.',
    done: [...CENTRES, ...TWO_LAYERS, ...YELLOW_EDGE_TOPS],
    lastLayer: true,
    steps: [
      {
        title: 'From a line',
        text: 'Look only at the yellow edges on the bottom face. If they make a line, hold it running left to right and do these six moves.',
        demo: { moves: YELLOW_CROSS, show: [...CENTRES, ...YELLOW_EDGE_TOPS], view: 'below' },
      },
      {
        title: 'From an L',
        text: 'If two yellow edges make an L, point it at the right and back sides. The moves turn it into a line, and once more makes the cross.',
        demo: { moves: repeat(YELLOW_CROSS, 2), show: [...CENTRES, ...YELLOW_EDGE_TOPS], view: 'below' },
      },
      {
        title: 'From just a dot',
        text: 'With no yellow edges showing, do the moves once to get an L. Then turn it to the side and finish as before.',
        demo: {
          moves: `${YELLOW_CROSS} ${repeat(YELLOW_CROSS_FROM_BEHIND, 2)}`,
          show: [...CENTRES, ...YELLOW_EDGE_TOPS],
          view: 'below',
        },
      },
    ],
  },
  {
    id: 'yellow-edges',
    title: 'Yellow edges',
    summary: 'Match the cross to the side centres.',
    done: [...CENTRES, ...TWO_LAYERS, ...edgesOn('D')],
    lastLayer: true,
    steps: [
      {
        title: 'Swap the edges round',
        text: 'Turn the bottom until as many edges as possible match their side centres. This pattern moves three edges round and leaves one alone. Repeat it until all four match.',
        demo: { moves: "R D R' D R D2 R'", show: [...CENTRES, ...edgesOn('D')], view: 'below' },
      },
    ],
  },
  {
    id: 'corner-places',
    title: 'Yellow corners: places',
    summary: 'Get every corner to its own spot, twisted or not.',
    done: [...CENTRES, ...TWO_LAYERS, ...edgesOn('D')],
    lastLayer: true,
    steps: [
      {
        title: 'Move three corners round',
        text: 'Look for a corner whose three colours match the centres around it, even if it is twisted. Keep it at the back right. These moves send the other three round. Do them again if they are not home yet.',
        demo: { moves: "D R D' L' D R' D' L", show: [...CENTRES, ...cornersOn('D')], view: 'below' },
      },
    ],
  },
  {
    id: 'corner-twists',
    title: 'Yellow corners: twists',
    summary: 'The last step. Trust it when it looks wrong.',
    done: EVERYTHING,
    lastLayer: true,
    steps: [
      {
        title: 'Twist, turn, twist',
        text: 'Repeat F′ U′ F U until the front right corner shows yellow on the bottom. Then turn only the bottom layer to bring in the next twisted corner, and repeat. The rest looks scrambled halfway through. It comes back by itself.',
        demo: { moves: `${repeat(TWIST, 2)} D ${repeat(TWIST, 4)} D'`, show: EVERYTHING, view: 'below' },
      },
    ],
  },
]
