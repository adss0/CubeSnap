import type { LayerStickers } from './layers'

const TILE = 18
const GAP = 2
const RIM = 6
const START = RIM + GAP

const at = (i: number) => START + i * (TILE + GAP)
const END = at(3)

/** Where the sliver of each neighbouring side goes: top, right, bottom, left. */
const PLACE = [
  (i: number) => ({ x: at(i), y: 0, width: TILE, height: RIM }),
  (i: number) => ({ x: END, y: at(i), width: RIM, height: TILE }),
  (i: number) => ({ x: at(i), y: END, width: TILE, height: RIM }),
  (i: number) => ({ x: 0, y: at(i), width: RIM, height: TILE }),
]

type LayerGlyphProps = { layer: LayerStickers; fill: (sticker: number) => string }

/** One face with a sliver of the sides: how last-layer cases are usually drawn. */
export const LayerGlyph = ({ layer, fill }: LayerGlyphProps) => (
  <svg className="lesson-glyph" viewBox={`-3 -3 ${END + RIM + 6} ${END + RIM + 6}`} aria-hidden="true">
    {layer.face.map((sticker, i) => (
      <rect key={sticker} x={at(i % 3)} y={at(Math.floor(i / 3))} width={TILE} height={TILE} rx="3" fill={fill(sticker)} />
    ))}
    {layer.sides.map((stickers, side) =>
      stickers.map((sticker, i) => <rect key={sticker} {...PLACE[side](i)} rx="2" fill={fill(sticker)} />),
    )}
  </svg>
)
