import { FACE_COLOR, FACE_NAME, type Face } from '../cube/colors'
import { STANDARD_SCHEME, isStandardScheme, setScheme, useScheme } from '../cube/scheme'
import { IsoCube } from '../ui/IsoCube'

/** Listed in the order you would look at a held cube. */
const FACE_ORDER: readonly Face[] = ['U', 'F', 'R', 'B', 'L', 'D']

/**
 * Lets you name and colour each face's stickers to match your cube, e.g. a cube
 * with pink instead of orange. Faces keep their positions, so the hold and every
 * move stay the same.
 */
export const ColorSchemeEditor = () => {
  const scheme = useScheme()
  const side = (face: Face) => Array<string>(9).fill(scheme[FACE_COLOR[face]].hex)

  const update = (face: Face, change: Partial<{ name: string; hex: string }>) => {
    const color = FACE_COLOR[face]
    setScheme({ ...scheme, [color]: { ...scheme[color], ...change } })
  }

  return (
    <div className="scheme">
      <div className="scheme__preview" aria-hidden="true">
        <IsoCube sides={{ up: side('U'), front: side('F'), right: side('R') }} />
        <IsoCube sides={{ up: side('D'), front: side('L'), right: side('B') }} />
      </div>
      <ul className="scheme__rows">
        {FACE_ORDER.map((face) => {
          const style = scheme[FACE_COLOR[face]]
          return (
            <li key={face}>
              <input
                type="color"
                value={style.hex}
                onChange={(event) => update(face, { hex: event.target.value })}
                aria-label={`Colour of the ${FACE_NAME[face]} face`}
              />
              <span className="scheme__face">{FACE_NAME[face]}</span>
              <input
                type="text"
                className="field"
                value={style.name}
                maxLength={16}
                autoComplete="off"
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
      <button type="button" className="btn" onClick={() => setScheme(STANDARD_SCHEME)} disabled={isStandardScheme(scheme)}>
        Use the standard colours
      </button>
    </div>
  )
}
