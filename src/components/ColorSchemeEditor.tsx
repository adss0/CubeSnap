import { FACE_COLOR, FACE_NAME, type Face } from '../cube/colors'
import { STANDARD_SCHEME, isStandardScheme, setScheme, useScheme } from '../cube/scheme'

/** Listed in the order you would look at a held cube. */
const FACE_ORDER: readonly Face[] = ['U', 'F', 'R', 'B', 'L', 'D']

/**
 * Lets you name and colour each face's stickers to match your cube, e.g. a cube
 * with pink instead of orange. Faces keep their positions, so the hold and every
 * move stay the same.
 */
export const ColorSchemeEditor = () => {
  const scheme = useScheme()

  const update = (face: Face, change: Partial<{ name: string; hex: string }>) => {
    const color = FACE_COLOR[face]
    setScheme({ ...scheme, [color]: { ...scheme[color], ...change } })
  }

  return (
    <details className="scheme-editor">
      <summary>Cube colours {isStandardScheme(scheme) ? '(standard)' : '(custom)'}</summary>
      <p className="hint">
        If your cube's stickers are not the standard colours, name and colour each face to match. The camera reads
        colours relative to the centres, so any six distinct colours work.
      </p>
      <ul className="scheme-rows">
        {FACE_ORDER.map((face) => {
          const style = scheme[FACE_COLOR[face]]
          return (
            <li key={face}>
              <span className="scheme-face">{FACE_NAME[face]}</span>
              <input
                type="color"
                value={style.hex}
                onChange={(event) => update(face, { hex: event.target.value })}
                aria-label={`Colour of the ${FACE_NAME[face]} face`}
              />
              <input
                type="text"
                value={style.name}
                maxLength={16}
                onChange={(event) => update(face, { name: event.target.value })}
                onBlur={(event) => {
                  if (!event.target.value.trim()) update(face, { name: STANDARD_SCHEME[FACE_COLOR[face]].name })
                }}
                aria-label={`Name of the ${FACE_NAME[face]} face colour`}
              />
            </li>
          )
        })}
      </ul>
      <button type="button" className="link-button" onClick={() => setScheme(STANDARD_SCHEME)} disabled={isStandardScheme(scheme)}>
        Reset to the standard colours
      </button>
    </details>
  )
}
