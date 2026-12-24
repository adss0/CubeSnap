import { useCallback, useEffect, useRef, useState } from 'react'
import { formatTime } from './stats'

export type TimerPhase = 'idle' | 'holding' | 'ready' | 'running'

/** How long to hold before releasing starts the timer, so a stray tap does not start it. */
const HOLD_MS = 300

/**
 * Hold-and-release timing. The running digits are written straight to the
 * element, so nothing re-renders while the clock runs. The result comes from
 * the press itself, not from the last frame drawn.
 */
export const useTimer = (onStop: (ms: number) => void) => {
  /** Attach this to the element that shows the digits. */
  const display = useRef<HTMLSpanElement>(null)
  const [phase, setPhase] = useState<TimerPhase>('idle')
  const [lastMs, setLastMs] = useState<number>()
  const startedAt = useRef(0)
  const holdTimer = useRef<number>(undefined)

  useEffect(() => () => clearTimeout(holdTimer.current), [])

  useEffect(() => {
    if (phase !== 'running') return
    let frame = 0
    const draw = () => {
      if (display.current) display.current.textContent = formatTime(performance.now() - startedAt.current)
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [phase])

  const press = useCallback(() => {
    if (phase === 'running') {
      const ms = performance.now() - startedAt.current
      if (display.current) display.current.textContent = formatTime(ms)
      setLastMs(ms)
      setPhase('idle')
      onStop(ms)
      return
    }
    if (phase !== 'idle') return
    setPhase('holding')
    holdTimer.current = window.setTimeout(() => setPhase('ready'), HOLD_MS)
  }, [onStop, phase])

  const release = useCallback(() => {
    clearTimeout(holdTimer.current)
    if (phase === 'ready') {
      startedAt.current = performance.now()
      setPhase('running')
    } else if (phase === 'holding') {
      setPhase('idle')
    }
  }, [phase])

  const cancel = useCallback(() => {
    clearTimeout(holdTimer.current)
    setPhase((current) => (current === 'running' ? current : 'idle'))
  }, [])

  return { display, phase, lastMs, press, release, cancel }
}
