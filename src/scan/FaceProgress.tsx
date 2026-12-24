import { FACE_COLOR, type Color, type Face } from '../cube/colors'
import { colorHex, faceColorName } from '../cube/scheme'
import type { ScanStep } from './scanOrder'

type FaceProgressProps = {
  steps: readonly ScanStep[]
  current: Face
  /** Colours read for each face that has been captured. */
  readings: Partial<Record<Face, readonly Color[]>>
  onSelect: (face: Face) => void
}

/** Six small faces that fill in with the colours read as you go. */
export const FaceProgress = ({ steps, current, readings, onSelect }: FaceProgressProps) => (
  <ol className="face-progress" aria-label="Faces to photograph">
    {steps.map(({ face }) => {
      const reading = readings[face]
      return (
        <li key={face}>
          <button
            type="button"
            className={reading ? 'face-tile face-tile--done' : 'face-tile'}
            aria-current={face === current ? 'step' : undefined}
            aria-label={`${faceColorName(face)} face${reading ? ', captured' : ''}`}
            onClick={() => onSelect(face)}
          >
            {Array.from({ length: 9 }, (_, i) => {
              const color = reading ? reading[i] : i === 4 ? FACE_COLOR[face] : undefined
              return <i key={i} style={color && { background: colorHex(color) }} />
            })}
          </button>
        </li>
      )
    })}
  </ol>
)
