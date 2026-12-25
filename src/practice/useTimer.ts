import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { inspectionCue, inspectionLabel, inspectionPenalty, type InspectionCue } from './inspection'
import { formatTime, type Penalty } from './stats'

export type TimerPhase = 'idle' | 'inspecting' | 'holding' | 'ready' | 'running'

/** How long to hold before releasing starts the timer, so a stray tap does not start it. */
const HOLD_MS = 300

type TimerOptions = {
  onStop: (ms: number, penalty?: Penalty) => void
  /** What the clock shows between solves. */
  resting: string
  /** Count down 15 seconds of inspection before each solve. */
  inspection?: boolean
}

/**
 * Hold-and-release timing, with optional inspection first. Changing digits are
 * written straight to the element, so nothing re-renders while the clock runs.
 * The result comes from the press itself, not from the last frame drawn.
 */
export const useTimer = ({ onStop, resting, inspection = false }: TimerOptions) => {
  /** Attach this to an empty element. It shows the digits. */
  const display = useRef<HTMLSpanElement>(null)
  const [phase, setPhase] = useState<TimerPhase>('idle')
  const [cue, setCue] = useState<InspectionCue>('calm')
  const startedAt = useRef(0)
  const inspectedAt = useRef<number>(undefined)
  const penalty = useRef<Penalty>(undefined)
  const holdTimer = useRef<number>(undefined)

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  useLayoutEffect(() => {
    if (phase === 'idle' && display.current) display.current.textContent = resting
  }, [phase, resting])

  useEffect(() => {
    if (phase === 'idle') return
    let frame = 0
    const draw = () => {
      const now = performance.now()
      if (display.current) {
        if (phase === 'running') display.current.textContent = formatTime(now - startedAt.current)
        else if (inspectedAt.current !== undefined) {
          display.current.textContent = inspectionLabel(now - inspectedAt.current)
          setCue(inspectionCue(now - inspectedAt.current))
        }
      }
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    if (cue !== 'calm') navigator.vibrate?.(cue === 'late' ? [60, 60, 60] : 40)
  }, [cue])

  /** Where an unfinished hold goes back to. */
  const settle = useCallback(() => setPhase(inspectedAt.current === undefined ? 'idle' : 'inspecting'), [])

  const press = useCallback(() => {
    if (phase === 'running') {
      setPhase('idle')
      onStop(performance.now() - startedAt.current, penalty.current)
      return
    }
    if (phase === 'idle' && inspection) {
      inspectedAt.current = performance.now()
      setPhase('inspecting')
      return
    }
    if (phase !== 'idle' && phase !== 'inspecting') return
    setPhase('holding')
    holdTimer.current = window.setTimeout(() => setPhase('ready'), HOLD_MS)
  }, [inspection, onStop, phase])

  const release = useCallback(() => {
    clearTimeout(holdTimer.current)
    if (phase === 'ready') {
      const now = performance.now()
      penalty.current = inspectedAt.current === undefined ? undefined : inspectionPenalty(now - inspectedAt.current)
      inspectedAt.current = undefined
      startedAt.current = now
      setCue('calm')
      setPhase('running')
    } else if (phase === 'holding') {
      settle()
    }
  }, [phase, settle])

  /** The hold was interrupted, e.g. the window lost focus. */
  const cancel = useCallback(() => {
    clearTimeout(holdTimer.current)
    if (phase === 'holding' || phase === 'ready') settle()
  }, [phase, settle])

  const stopInspection = useCallback(() => {
    if (phase === 'running') return
    clearTimeout(holdTimer.current)
    inspectedAt.current = undefined
    setCue('calm')
    setPhase('idle')
  }, [phase])

  return { display, phase, cue, press, release, cancel, stopInspection }
}

export type Timer = ReturnType<typeof useTimer>
