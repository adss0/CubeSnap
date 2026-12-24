import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { FACE_COLOR, type Face } from '../cube/colors'
import { colorName } from '../cube/scheme'
import { guessColor, sampleFace, type GridSquare, type Rgb } from './colorDetection'
import type { Frame } from './frames'
import { GuideGrid } from './GuideGrid'
import { MediaBox } from './MediaBox'

type FrameAdjusterProps = {
  frame: Frame
  face: Face
  initialSquare: GridSquare
  onConfirm: (samples: Rgb[]) => void
  onRetake: () => void
}

const clampSquare = (square: GridSquare, frame: Frame): GridSquare => {
  const size = Math.min(square.size, frame.width, frame.height)
  return {
    size,
    x: Math.min(Math.max(0, square.x), frame.width - size),
    y: Math.min(Math.max(0, square.y), frame.height - size),
  }
}

/** Shows a still photo with a movable, resizable 3x3 grid, and what each cell reads as. */
export const FrameAdjuster = ({ frame, face, initialSquare, onConfirm, onRetake }: FrameAdjusterProps) => {
  const [square, setSquare] = useState(() => clampSquare(initialSquare, frame))
  const drag = useRef<{ pointerX: number; pointerY: number; start: GridSquare; scale: number }>(undefined)
  const samples = useMemo(() => sampleFace(frame.pixels, square), [frame, square])
  const guesses = samples.map(guessColor)
  const expected = FACE_COLOR[face]
  const minSide = Math.min(frame.width, frame.height)

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.parentElement?.getBoundingClientRect()
    if (!box) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { pointerX: event.clientX, pointerY: event.clientY, start: square, scale: frame.width / box.width }
  }

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current) return
    const dx = (event.clientX - current.pointerX) * current.scale
    const dy = (event.clientY - current.pointerY) * current.scale
    setSquare(clampSquare({ ...current.start, x: current.start.x + dx, y: current.start.y + dy }, frame))
  }

  const endDrag = () => {
    drag.current = undefined
  }

  const resize = (fraction: number) => {
    const size = minSide * fraction
    const centreX = square.x + square.size / 2
    const centreY = square.y + square.size / 2
    setSquare(clampSquare({ size, x: centreX - size / 2, y: centreY - size / 2 }, frame))
  }

  return (
    <>
      <div className="scan__view">
        <MediaBox media={frame} mode="contain">
          <img src={frame.url} alt={`Photo of the ${colorName(expected)} face`} draggable={false} />
          <GuideGrid
            square={square}
            media={frame}
            guesses={guesses}
            drag={{ onPointerDown: startDrag, onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag }}
          />
        </MediaBox>
      </div>
      <div className="scan__panel">
        <div className="scan__instruction">
          <div>
            <h1>Line up the grid</h1>
            <p>Drag it over the nine stickers. Each dot shows the colour read there.</p>
          </div>
        </div>
        {guesses[4] !== expected && (
          <p className="notice">
            The centre reads as {colorName(guesses[4])}, but this should be the {colorName(expected)} face. Check that the
            grid sits on the right face. Lighting is corrected later, so a near miss is fine.
          </p>
        )}
        <label className="scan__size">
          Grid size
          <input
            type="range"
            min={0.2}
            max={1}
            step={0.01}
            value={square.size / minSide}
            onChange={(event) => resize(Number(event.target.value))}
          />
        </label>
        <div className="scan__actions">
          <button type="button" className="btn btn--large" onClick={onRetake}>
            Discard
          </button>
          <button type="button" className="btn btn--primary btn--large" onClick={() => onConfirm(samples)}>
            Use this photo
          </button>
        </div>
      </div>
    </>
  )
}
