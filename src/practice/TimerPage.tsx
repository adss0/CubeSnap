import { useCallback, useEffect, useState } from 'react'
import { faceColorName, useScheme } from '../cube/scheme'
import { randomScramble } from '../cube/solver'
import { pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import { PenaltyPicker } from './PenaltyPicker'
import { SessionPicker } from './SessionPicker'
import { setInspection, useSessions } from './sessions'
import { SolveDialog } from './SolveDialog'
import { averageOf, bestTime, formatSolve, formatTime, resultOf, type Penalty } from './stats'
import { TimerFace } from './TimerFace'
import { addTime, useTimes } from './times'
import { useTimer } from './useTimer'
import { useTimerKeys } from './useTimerKeys'

type TimerPageProps = {
  /** Puts the scramble on the cube and shows how to solve it. */
  onShowSolution: (scramble: string) => void
}

const RECENT = 5

type Scramble = { request: number; text?: string }

export const TimerPage = ({ onShowSolution }: TimerPageProps) => {
  useScheme()
  const times = useTimes()
  const { inspection } = useSessions()
  /** The solve on the clock, and the one opened for editing, by when they happened. */
  const [lastAt, setLastAt] = useState<number>()
  const [openAt, setOpenAt] = useState<number>()
  const [request, setRequest] = useState(0)
  const [result, setResult] = useState<Scramble>()
  const settled = result?.request === request
  const scramble = settled ? result.text : undefined
  const failed = settled && scramble === undefined

  const nextScramble = useCallback(() => setRequest((n) => n + 1), [])

  useEffect(() => {
    let current = true
    randomScramble()
      .then((text) => current && setResult({ request, text }))
      .catch(() => current && setResult({ request }))
    return () => {
      current = false
    }
  }, [request])

  const finish = useCallback(
    (ms: number, penalty?: Penalty) => {
      const at = Date.now()
      addTime({ ms, scramble: scramble ?? '', at, penalty })
      setLastAt(at)
      nextScramble()
    },
    [nextScramble, scramble],
  )

  const last = times.find((time) => time.at === lastAt)
  const open = times.find((time) => time.at === openAt)
  const resting = last ? formatSolve(last) : formatTime(0)
  const timer = useTimer({ onStop: finish, resting, inspection })
  useTimerKeys(timer)
  const { phase } = timer
  const inspecting = inspection && phase !== 'idle' && phase !== 'running'
  const isBest = last !== undefined && times.length > 1 && resultOf(last) === bestTime(times)
  const recent = times.slice(-RECENT).reverse()

  return (
    <div className="page page--fixed timer-page" data-phase={phase} data-cue={timer.cue}>
      <div className="timer-page__bar">
        <SessionPicker />
        <label className="switch">
          Inspection
          <input
            type="checkbox"
            role="switch"
            checked={inspection}
            disabled={phase !== 'idle'}
            onChange={(event) => setInspection(event.target.checked)}
          />
        </label>
      </div>
      <header className="timer-page__scramble">
        <div className="timer-page__moves" aria-live="polite">
          {scramble ? (
            <p key={scramble}>{scramble}</p>
          ) : failed ? (
            <p className="timer-page__failed">No scramble this time. Try another.</p>
          ) : (
            <span className="skeleton" aria-label="Making a scramble" />
          )}
        </div>
        <div className="timer-page__tools">
          <button type="button" className="btn btn--ghost" onClick={nextScramble}>
            <Icon name="shuffle" />
            New scramble
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => scramble && onShowSolution(scramble)}
            disabled={!scramble}
          >
            <Icon name="solve" />
            Show solution
          </button>
        </div>
        <p className="timer-page__hold">
          Scramble with {faceColorName('U')} on top and {faceColorName('F')} facing you.
        </p>
      </header>

      <TimerFace timer={timer} resting={resting} inspection={inspection} note={isBest && <strong>New personal best</strong>} />

      <div className="timer-page__after">
        {inspecting ? (
          <button type="button" className="btn btn--ghost" onClick={timer.stopInspection}>
            Cancel inspection
          </button>
        ) : (
          last && <PenaltyPicker time={last} />
        )}
      </div>

      <footer className="timer-page__footer">
        <dl className="figures">
          <div>
            <dt>Best</dt>
            <dd>{formatTime(bestTime(times))}</dd>
          </div>
          <div>
            <dt>Average of 5</dt>
            <dd>{formatTime(averageOf(times, 5))}</dd>
          </div>
          <div>
            <dt>Average of 12</dt>
            <dd>{formatTime(averageOf(times, 12))}</dd>
          </div>
        </dl>
        {recent.length > 0 && (
          <div className="recent">
            <ol aria-label="Latest times, newest first">
              {recent.map((time) => (
                <li key={time.at}>
                  <button
                    type="button"
                    onClick={() => setOpenAt(time.at)}
                    data-tip="Edit"
                    aria-label={`${formatSolve(time)}. Edit this time.`}
                  >
                    {formatSolve(time)}
                  </button>
                </li>
              ))}
            </ol>
            <a className="text-btn" href={pathTo('stats')}>
              All {times.length}
            </a>
          </div>
        )}
      </footer>

      {open && <SolveDialog time={open} onClose={() => setOpenAt(undefined)} />}
    </div>
  )
}
