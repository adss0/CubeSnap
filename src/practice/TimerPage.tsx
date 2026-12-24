import { useCallback, useEffect, useState } from 'react'
import { faceColorName, useScheme } from '../cube/scheme'
import { randomScramble } from '../cube/solver'
import { setQuiet } from '../shell/quiet'
import { pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import { averageOf, bestTime, formatTime } from './stats'
import { addTime, removeTime, useTimes } from './times'
import { useTimer, type TimerPhase } from './useTimer'

type TimerPageProps = {
  /** Puts the scramble on the cube and shows how to solve it. */
  onShowSolution: (scramble: string) => void
}

const RECENT = 5
const HINT: Record<TimerPhase, { keyboard: string; touch: string }> = {
  idle: { keyboard: 'Hold Space, then let go to start', touch: 'Press and hold, then let go to start' },
  holding: { keyboard: 'Keep holding', touch: 'Keep holding' },
  ready: { keyboard: 'Let go to start', touch: 'Let go to start' },
  running: { keyboard: 'Press any key to stop', touch: 'Tap anywhere to stop' },
}

type Scramble = { request: number; text?: string }

export const TimerPage = ({ onShowSolution }: TimerPageProps) => {
  useScheme()
  const times = useTimes()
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
    (ms: number) => {
      addTime({ ms, scramble: scramble ?? '', at: Date.now() })
      nextScramble()
    },
    [nextScramble, scramble],
  )
  const { display, phase, lastMs, press, release, cancel } = useTimer(finish)
  const running = phase === 'running'

  useEffect(() => {
    setQuiet(running)
    return () => setQuiet(false)
  }, [running])

  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        if (event.key === ' ' && phase !== 'idle') event.preventDefault()
        return
      }
      if (running) {
        event.preventDefault()
        press()
        return
      }
      // A focused button or link keeps Space for itself.
      if (event.key !== ' ' || (event.target as HTMLElement).closest('a, button:not(.timer), input, dialog')) return
      event.preventDefault()
      press()
    }
    const onUp = (event: KeyboardEvent) => {
      if (event.key !== ' ') return
      if (phase === 'holding' || phase === 'ready') event.preventDefault()
      release()
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', cancel)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', cancel)
    }
  }, [cancel, phase, press, release, running])

  const isBest = phase === 'idle' && lastMs !== undefined && times.length > 1 && lastMs === bestTime(times)
  const recent = times.slice(-RECENT).reverse()

  return (
    <div className="page page--fixed timer-page" data-phase={phase}>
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

      <button
        type="button"
        className="timer"
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          press()
        }}
        onPointerUp={release}
        onPointerCancel={cancel}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => event.key === ' ' && event.preventDefault()}
        aria-label={`Timer. Last time ${formatTime(lastMs ?? 0)}. ${HINT[phase].keyboard}.`}
      >
        <span ref={display} className="timer__digits">
          {formatTime(lastMs ?? 0)}
        </span>
        <span className="timer__hint">
          {isBest ? (
            <strong>New personal best</strong>
          ) : (
            <>
              <span className="timer__hint-keyboard">{HINT[phase].keyboard}</span>
              <span className="timer__hint-touch">{HINT[phase].touch}</span>
            </>
          )}
        </span>
      </button>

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
                    onClick={() => removeTime(time)}
                    data-tip="Delete"
                    aria-label={`${formatTime(time.ms)}. Delete this time.`}
                  >
                    {formatTime(time.ms)}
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
    </div>
  )
}
