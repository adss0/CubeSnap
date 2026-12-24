const UNIT = 13

/** Each placement maps a flat 39x39 face onto one side of an isometric cube. */
const PLACEMENT = {
  up: 'matrix(0.866 0.5 -0.866 0.5 50 5)',
  front: 'matrix(0.866 0.5 0 1 16.2 24.5)',
  right: 'matrix(0.866 -0.5 0 1 50 44)',
}

type Side = keyof typeof PLACEMENT
const SIDES = ['up', 'front', 'right'] as const

/** An unpainted sticker, shaded per side so the cube still reads as solid. */
const BLANK: Record<Side, string> = { up: '#3a3d46', front: '#2c2f36', right: '#24262c' }

type IsoCubeProps = {
  /** Nine colours per side, row by row. Leave one undefined for a blank sticker. */
  sides: Record<Side, readonly (string | undefined)[]>
  label?: string
  className?: string
}

/** A small flat drawing of a cube, for places where a live 3D one would be too much. */
export const IsoCube = ({ sides, label, className }: IsoCubeProps) => (
  <svg
    className={className}
    viewBox="14 3 72 82"
    {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
  >
    {SIDES.map((side) => (
      <g key={side} transform={PLACEMENT[side]}>
        {Array.from({ length: 9 }, (_, i) => (
          <rect
            key={i}
            x={(i % 3) * UNIT + 0.7}
            y={Math.floor(i / 3) * UNIT + 0.7}
            width={UNIT - 1.4}
            height={UNIT - 1.4}
            rx="2"
            fill={sides[side][i] ?? BLANK[side]}
          />
        ))}
      </g>
    ))}
  </svg>
)
