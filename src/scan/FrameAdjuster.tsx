import { useMemo, useRef, useState, type PointerEvent } from 'react'
import { FACE_COLOR, type Face } from '../cube/colors'
import { colorHex, colorLetter, colorName } from '../cube/scheme'
import { guessColor, sampleFace, type GridSquare, type Rgb } from './colorDetection'
import type { Frame } from './frames'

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

  const resize = (fraction: number) => {
    const size = minSide * fraction
    const centreX = square.x + square.size / 2
    const centreY = square.y + square.size / 2
    setSquare(clampSquare({ size, x: centreX - size / 2, y: centreY - size / 2 }, frame))
  }

  return (
    <div className="adjuster">
      <div className="frame">
        <img src={frame.url} alt={`Photo of the ${colorName(expected)} face`} draggable={false} />
        <div
          className="grid-overlay grid-overlay--movable"
          style={{
            left: `${(square.x / frame.width) * 100}%`,
            top: `${(square.y / frame.height) * 100}%`,
            width: `${(square.size / frame.width) * 100}%`,
            height: `${(square.size / frame.height) * 100}%`,
          }}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={() => (drag.current = undefined)}
          onPointerCancel={() => (drag.current = undefined)}
          aria-label="Sticker grid. Drag to line it up with the cube."
        >
          {guesses.map((color, i) => (
            <span key={i} className="grid-cell">
              <span className="grid-dot" style={{ background: colorHex(color) }} />
            </span>
          ))}
        </div>
      </div>

      <label className="size-control">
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

      <div className="face-preview" aria-label="What each sticker reads as">
        {guesses.map((color, i) => (
          <span key={i} className="mini-sticker" style={{ background: colorHex(color) }}>
            {colorLetter(color)}
          </span>
        ))}
      </div>
      {guesses[4] !== expected && (
        <p className="warning">
          The centre reads as {colorName(guesses[4])}, but this should be the {colorName(expected)} face. Check that the right face is
          showing and the grid sits over the stickers. (The final reading adjusts for lighting, so a near miss is fine.)
        </p>
      )}

      <div className="actions">
        <button type="button" onClick={onRetake}>Retake</button>
        <button type="button" className="primary" onClick={() => onConfirm(samples)}>
          Use this photo
        </button>
      </div>
    </div>
  )
}
