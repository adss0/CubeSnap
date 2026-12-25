/** The stickers of a layer seen straight on: nine on the face, then three per side in reading order. */
export type LayerStickers = { face: readonly number[]; sides: readonly (readonly number[])[] }

const nineFrom = (first: number) => Array.from({ length: 9 }, (_, i) => first + i)

export const TOP_LAYER: LayerStickers = {
  face: nineFrom(0),
  sides: [
    [47, 46, 45],
    [11, 10, 9],
    [18, 19, 20],
    [36, 37, 38],
  ],
}
export const BOTTOM_LAYER: LayerStickers = {
  face: nineFrom(27),
  sides: [
    [24, 25, 26],
    [15, 16, 17],
    [53, 52, 51],
    [44, 43, 42],
  ],
}

export const BLANK_STICKER = '#2c2f36'
