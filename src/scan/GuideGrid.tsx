import type { PointerEventHandler } from 'react'
import type { Color } from '../cube/colors'
import { colorHex } from '../cube/scheme'
import type { GridSquare } from './colorDetection'
import type { Size } from './fitMedia'

type GuideGridProps = {
  square: GridSquare
  media: Size
  /** What each sticker reads as right now. */
  guesses?: readonly Color[]
  /** The centre matches the face being asked for. */
  matched?: boolean
  /** Drag handlers, when the grid can be moved. */
  drag?: Record<'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel', PointerEventHandler<HTMLDivElement>>
}

/** The 3x3 alignment guide, placed over the exact area that is sampled. */
export const GuideGrid = ({ square, media, guesses, matched = false, drag }: GuideGridProps) => (
  <div
    className={['guide', matched ? 'guide--matched' : '', drag ? 'guide--movable' : ''].join(' ')}
    style={{
      left: `${(square.x / media.width) * 100}%`,
      top: `${(square.y / media.height) * 100}%`,
      width: `${(square.size / media.width) * 100}%`,
      height: `${(square.size / media.height) * 100}%`,
    }}
    aria-hidden={drag ? undefined : true}
    aria-label={drag ? 'Sticker grid. Drag to line it up with the cube.' : undefined}
    {...drag}
  >
    <span className="guide__corners" />
    {Array.from({ length: 9 }, (_, i) => (
      <span key={i} className="guide__cell">
        {guesses && <span className="guide__reading" style={{ background: colorHex(guesses[i]) }} />}
      </span>
    ))}
  </div>
)
