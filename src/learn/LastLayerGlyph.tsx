import { FACES, FACE_COLOR } from '../cube/colors'
import { colorHex } from '../cube/scheme'
import { LayerGlyph } from './LayerGlyph'
import { BLANK_STICKER, BOTTOM_LAYER } from './layers'

/** The bottom face with the given stickers solved. */
export const LastLayerGlyph = ({ done }: { done: ReadonlySet<number> }) => (
  <LayerGlyph
    layer={BOTTOM_LAYER}
    fill={(sticker) => (done.has(sticker) ? colorHex(FACE_COLOR[FACES[Math.floor(sticker / 9)]]) : BLANK_STICKER)}
  />
)
