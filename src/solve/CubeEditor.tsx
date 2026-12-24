import { useState } from 'react'
import { ColorPalette } from '../components/ColorPalette'
import { CubeNet } from '../components/CubeNet'
import type { Color } from '../cube/colors'
import { faceColorName } from '../cube/scheme'
import { SOLVE_MODE_DETAIL, SOLVE_MODE_OPTIONS } from '../cube/solution'
import { pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import { Segmented } from '../ui/Segmented'
import { TileLoader } from '../ui/TileLoader'
import type { CubeSession } from './useCubeSession'

/** Enter or correct the cube's stickers, pick a method, and solve. */
export const CubeEditor = ({ session }: { session: CubeSession }) => {
  const [brush, setBrush] = useState<Color>('white')
  const { colors, uncertain, errors, mode, solving, warming } = session
  const toCheck = uncertain.size

  return (
    <div className="page editor">
      <header className="page-head">
        <div>
          <h1>Your cube</h1>
          <p className="page-head__sub">
            Hold it with {faceColorName('U')} on top and {faceColorName('F')} facing you.
          </p>
        </div>
        <div className="page-head__actions">
          <button type="button" className="icon-btn" data-tip="Random scramble" aria-label="Random scramble" onClick={session.scramble}>
            <Icon name="shuffle" />
          </button>
          <button type="button" className="icon-btn" data-tip="Reset to solved" aria-label="Reset to solved" onClick={session.reset}>
            <Icon name="retry" />
          </button>
        </div>
      </header>

      <div className="editor__body">
        <section className="editor__net" aria-label="Stickers">
          <CubeNet colors={colors} onStickerClick={(index) => session.paint(index, brush)} uncertain={uncertain} />
          <p className="editor__hint">
            {toCheck > 0
              ? `Check the ${toCheck} marked sticker${toCheck === 1 ? '' : 's'} against your cube. Tap to repaint.`
              : 'Pick a colour, then tap stickers to paint. Centres are fixed.'}
          </p>
        </section>

        <div className="editor__panel">
          <a className="btn btn--block" href={pathTo('scan')}>
            <Icon name="scan" />
            Scan with camera
          </a>
          <ColorPalette colors={colors} selected={brush} onSelect={setBrush} />
          <div className="editor__mode">
            <Segmented label="Solve mode" options={SOLVE_MODE_OPTIONS} value={mode} onChange={session.setMode} />
            <p className="muted">{SOLVE_MODE_DETAIL[mode]}</p>
          </div>
          {errors.length > 0 && (
            <ul className="notice" role="alert">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}
          <div className="editor__go">
            <button type="button" className="btn btn--primary btn--large btn--block" onClick={session.solve} disabled={solving}>
              {solving ? (
                <>
                  <TileLoader small />
                  {warming ? 'Warming up the solver' : 'Solving'}
                </>
              ) : (
                'Solve'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
