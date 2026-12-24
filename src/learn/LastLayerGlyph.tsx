import { FACES, FACE_COLOR } from '../cube/colors'
import { colorHex } from '../cube/scheme'

const TILE = 18
const GAP = 2
const RIM = 6
const START = RIM + GAP
const BLANK = '#2c2f36'

const at = (i: number) => START + i * (TILE + GAP)
const END = at(3)

const bottom = FACES.indexOf('D') * 9
/** The sticker under each bottom-face edge, in reading order, for the four sides around it. */
const RIMS = [
  { stickers: [24, 25, 26], place: (i: number) => ({ x: at(i), y: 0, width: TILE, height: RIM }) },
  { stickers: [15, 16, 17], place: (i: number) => ({ x: END, y: at(i), width: RIM, height: TILE }) },
  { stickers: [53, 52, 51], place: (i: number) => ({ x: at(i), y: END, width: TILE, height: RIM }) },
  { stickers: [44, 43, 42], place: (i: number) => ({ x: 0, y: at(i), width: RIM, height: TILE }) },
]

/** The bottom face seen straight on, with a sliver of the sides: how last-layer cases are usually drawn. */
export const LastLayerGlyph = ({ done }: { done: ReadonlySet<number> }) => {
  const fill = (sticker: number) => (done.has(sticker) ? colorHex(FACE_COLOR[FACES[Math.floor(sticker / 9)]]) : BLANK)
  return (
    <svg className="lesson-glyph" viewBox={`-3 -3 ${END + RIM + 6} ${END + RIM + 6}`} aria-hidden="true">
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={at(i % 3)} y={at(Math.floor(i / 3))} width={TILE} height={TILE} rx="3" fill={fill(bottom + i)} />
      ))}
      {RIMS.map(({ stickers, place }) =>
        stickers.map((sticker, i) => <rect key={sticker} {...place(i)} rx="2" fill={fill(sticker)} />),
      )}
    </svg>
  )
}
