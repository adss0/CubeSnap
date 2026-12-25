import { useCallback, useState } from 'react'
import { CubeStage } from '../components/CubeStage'
import { faceColorName, useScheme } from '../cube/scheme'
import { formatTime } from '../practice/stats'
import { TimerFace } from '../practice/TimerFace'
import { useTimer } from '../practice/useTimer'
import { useTimerKeys } from '../practice/useTimerKeys'
import { pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import type { AlgCase } from './cases'
import { addCaseTime, pickCase, useTrainerRecord, type CaseTime } from './record'
import { makeDrill } from './setup'

const quarter = () => Math.floor(Math.random() * 4)
const nothing = () => {}

const nextDrill = (cases: readonly AlgCase[], times: readonly CaseTime[], previous?: string) =>
  makeDrill(pickCase(cases, times, previous), quarter(), quarter())

/** Set the case up, recognise it, time the algorithm, repeat. */
export const DrillPage = ({ cases }: { cases: readonly AlgCase[] }) => {
  useScheme()
  const { times } = useTrainerRecord()
  const [drill, setDrill] = useState(() => nextDrill(cases, times))
  const [revealed, setRevealed] = useState(false)
  const [lastMs, setLastMs] = useState(0)
  const { algCase, setup, facelets, mask } = drill

  const skip = useCallback(() => {
    setDrill(nextDrill(cases, times, algCase.id))
    setRevealed(false)
  }, [algCase, cases, times])

  const finish = useCallback(
    (ms: number) => {
      addCaseTime(algCase, ms)
      setLastMs(ms)
      skip()
    },
    [algCase, skip],
  )

  const resting = formatTime(lastMs)
  const timer = useTimer({ onStop: finish, resting })
  useTimerKeys(timer)

  return (
    <div className="page page--fixed drill" data-phase={timer.phase}>
      <div className="drill__case">
        <header>
          <a
            className="icon-btn"
            href={pathTo('trainer', cases.length === 1 ? cases[0].id : undefined)}
            aria-label={cases.length === 1 ? 'Back to the case' : 'All algorithms'}
          >
            <Icon name="previous" />
          </a>
          <p>{cases.length === 1 ? cases[0].name : `${cases.length} cases mixed`}</p>
        </header>
        <div className="drill__cube">
          <CubeStage
            facelets={facelets}
            mask={mask}
            durationMs={0}
            onAnimationEnd={nothing}
            interaction="orbit"
            label="The case to solve. Drag sideways to look around."
          />
        </div>
        <div className="drill__setup">
          <p>
            Set it up on a solved cube, {faceColorName('D')} on top and {faceColorName('F')} facing you:
          </p>
          <p key={setup} className="drill__moves">
            {setup}
          </p>
        </div>
      </div>

      <div className="drill__clock">
        <TimerFace timer={timer} resting={resting} />
        <footer>
          <div className="drill__answer" aria-live="polite">
            {revealed && (
              <>
                <strong>{algCase.name}</strong>
                <span className="drill__moves">{algCase.moves}</span>
              </>
            )}
          </div>
          <div className="drill__actions">
            <button type="button" className="btn" onClick={() => setRevealed(!revealed)}>
              {revealed ? 'Hide answer' : 'Show answer'}
            </button>
            <button type="button" className="btn" onClick={skip}>
              Skip
              <Icon name="next" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}
