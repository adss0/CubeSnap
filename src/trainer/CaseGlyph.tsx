import { FACE_COLOR, type Face } from '../cube/colors'
import { colorHex } from '../cube/scheme'
import { LayerGlyph } from '../learn/LayerGlyph'
import { BLANK_STICKER, TOP_LAYER } from '../learn/layers'
import type { AlgCase } from './cases'
import { caseStart } from './setup'

/** The case from above, held ready for its algorithm. */
export const CaseGlyph = ({ algCase }: { algCase: AlgCase }) => {
  const { facelets, mask } = caseStart(algCase)
  return (
    <LayerGlyph
      layer={TOP_LAYER}
      fill={(sticker) => (mask[sticker] === '1' ? colorHex(FACE_COLOR[facelets[sticker] as Face]) : BLANK_STICKER)}
    />
  )
}
