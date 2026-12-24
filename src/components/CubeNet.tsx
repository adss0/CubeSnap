import {
  FACES,
  FACE_NAME,
  STICKERS_PER_FACE,
  isCenterIndex,
  type CubeColors,
  type Face,
} from '../cube/colors'
import { colorHex, colorLetter, colorName } from '../cube/scheme'

/** Where each face sits in the unfolded cross, as [column, row] in a 4x3 grid. */
const NET_POSITION: Record<Face, [number, number]> = {
  U: [2, 1],
  L: [1, 2],
  F: [2, 2],
  R: [3, 2],
  B: [4, 2],
  D: [2, 3],
}

type CubeNetProps = {
  colors: CubeColors
  onStickerClick?: (index: number) => void
  highlightFace?: Face
  /** Stickers to outline because the scan was unsure about them. */
  uncertain?: ReadonlySet<number>
}

export const CubeNet = ({ colors, onStickerClick, highlightFace, uncertain }: CubeNetProps) => (
  <div className={onStickerClick ? 'cube-net cube-net--editable' : 'cube-net'} role="group" aria-label="Unfolded cube">
    {FACES.map((face, faceIndex) => {
      const [column, row] = NET_POSITION[face]
      const offset = faceIndex * STICKERS_PER_FACE
      const isHighlighted = face === highlightFace
      return (
        <div
          key={face}
          className={isHighlighted ? 'net-face net-face--highlight' : 'net-face'}
          style={{ gridColumn: column, gridRow: row }}
          aria-label={`${FACE_NAME[face]} face`}
        >
          {Array.from({ length: STICKERS_PER_FACE }, (_, i) => {
            const index = offset + i
            const color = colors[index]
            const editable = onStickerClick !== undefined && !isCenterIndex(index)
            return (
              <button
                key={index}
                type="button"
                className={uncertain?.has(index) ? 'sticker sticker--uncertain' : 'sticker'}
                style={{ background: colorHex(color) }}
                disabled={!editable}
                onClick={editable ? () => onStickerClick(index) : undefined}
                aria-label={`${FACE_NAME[face]} sticker ${i + 1}: ${colorName(color)}${uncertain?.has(index) ? ' (please check)' : ''}`}
              >
                <span className="sticker-letter">{colorLetter(color)}</span>
              </button>
            )
          })}
        </div>
      )
    })}
  </div>
)
