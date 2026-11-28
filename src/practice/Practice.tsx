import { useCallback, useEffect, useRef, useState } from 'react'
import { faceColorName } from '../cube/scheme'
import { randomScramble } from '../cube/solver'
import { averageOf, bestTime, formatTime, loadTimes, saveTimes, type SolveTime } from './stats'

type TimerPhase = 'idle' | 'holding' | 'ready' | 'running'

/** How long to hold before releasing starts the timer, so a stray tap does not start it. */
const HOLD_MS = 300

type PracticeProps = {
  /** Loads the scramble onto the cube editor so the app can show how to solve it. */
  onShowSolution: (scramble: string) => void
}

export const Practice = ({ onShowSolution }: PracticeProps) => {
  const [request, setRequest] = useState(0)
  const [result, setResult] = useState<{ request: number; text: string }>()
  const scramble = result?.request === request ? result.text : undefined
  const [times, setTimes] = useState<SolveTime[]>(loadTimes)
  const [phase, setPhase] = useState<TimerPhase>('idle')
  const [elapsed, setElapsed] = useState(0)
  const startedAt = useRef(0)
  const holdTimer = useRef<number>(undefined)

  const nextScramble = useCallback(() => setRequest((n) => n + 1), [])

  useEffect(() => {
    let current = true
    randomScramble()
      .then((text) => current && setResult({ request, text }))
      .catch(() => current && setResult({ request, text: 'Could not make a scramble. Try again.' }))
    return () => {
      current = false
    }
  }, [request])

  useEffect(() => saveTimes(times), [times])
  useEffect(() => () => clearTimeout(holdTimer.current), [])

  useEffect(() => {
    if (phase !== 'running') return
    let frame = 0
    const loop = () => {
      setElapsed(performance.now() - startedAt.current)
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  const press = useCallback(() => {
    if (phase === 'running') {
      const ms = performance.now() - startedAt.current
      setElapsed(ms)
      setPhase('idle')
      if (scramble) setTimes((current) => [...current, { ms, scramble, at: Date.now() }])
      nextScramble()
      return
    }
    if (phase !== 'idle') return
    setPhase('holding')
    holdTimer.current = window.setTimeout(() => setPhase('ready'), HOLD_MS)
  }, [nextScramble, phase, scramble])

  const release = useCallback(() => {
    clearTimeout(holdTimer.current)
    if (phase === 'ready') {
      startedAt.current = performance.now()
      setElapsed(0)
      setPhase('running')
    } else if (phase === 'holding') {
      setPhase('idle')
    }
  }, [phase])

  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.repeat) return
      event.preventDefault()
      press()
    }
    const onUp = (event: KeyboardEvent) => {
      if (event.key !== ' ') return
      event.preventDefault()
      release()
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
    }
  }, [press, release])

  const removeTime = (at: number) => setTimes((current) => current.filter((t) => t.at !== at))
  const clearTimes = () => {
    if (window.confirm(`Delete all ${times.length} times? This cannot be undone.`)) setTimes([])
  }

  const hint = {
    idle: 'Hold Space (or press and hold the timer), then let go to start.',
    holding: 'Keep holding…',
    ready: 'Let go to start!',
    running: 'Press any time to stop.',
  }[phase]

  return (
    <section className="practice">
      <div className="step-card">
        <p className="step-count">
          Scramble ({faceColorName('U')} on top, {faceColorName('F')} facing you)
        </p>
        <p className="scramble">{scramble ?? 'Making a scramble…'}</p>
        <div className="actions">
          <button type="button" onClick={nextScramble} disabled={phase === 'running'}>
            New scramble
          </button>
          <button
            type="button"
            onClick={() => scramble && onShowSolution(scramble)}
            disabled={!scramble || phase === 'running'}
          >
            Show me how to solve it
          </button>
        </div>
      </div>

      <button
        type="button"
        className={`timer timer--${phase}`}
        onPointerDown={(event) => {
          event.preventDefault()
          press()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(event) => event.key === ' ' && event.preventDefault()}
        aria-live="off"
        aria-label={`Timer: ${formatTime(elapsed)}. ${hint}`}
      >
        <span className="timer-value">{formatTime(elapsed)}</span>
        <span className="timer-hint">{hint}</span>
      </button>

      <dl className="stats">
        <div>
          <dt>Best</dt>
          <dd>{formatTime(bestTime(times))}</dd>
        </div>
        <div>
          <dt>Avg of 5</dt>
          <dd>{formatTime(averageOf(times, 5))}</dd>
        </div>
        <div>
          <dt>Avg of 12</dt>
          <dd>{formatTime(averageOf(times, 12))}</dd>
        </div>
        <div>
          <dt>Solves</dt>
          <dd>{times.length}</dd>
        </div>
      </dl>

      {times.length > 0 && (
        <>
          <ol className="time-list" reversed>
            {[...times].reverse().map((time) => (
              <li key={time.at}>
                <span className="time-value">{formatTime(time.ms)}</span>
                <span className="time-scramble" title={time.scramble}>
                  {time.scramble}
                </span>
                <button type="button" className="link-button" onClick={() => removeTime(time.at)} aria-label={`Delete ${formatTime(time.ms)}`}>
                  ✕
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="link-button" onClick={clearTimes}>
            Delete all times
          </button>
        </>
      )}
    </section>
  )
}
