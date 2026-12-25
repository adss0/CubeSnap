import type { ReactNode } from 'react'
import type { InspectionCue } from './inspection'
import type { Timer, TimerPhase } from './useTimer'

type Hint = { keyboard: string; touch: string }

const HINT: Record<Exclude<TimerPhase, 'inspecting'>, Hint> = {
  idle: { keyboard: 'Hold Space, then let go to start', touch: 'Press and hold, then let go to start' },
  holding: { keyboard: 'Keep holding', touch: 'Keep holding' },
  ready: { keyboard: 'Let go to start', touch: 'Let go to start' },
  running: { keyboard: 'Press any key to stop', touch: 'Tap anywhere to stop' },
}
const START_INSPECTION: Hint = { keyboard: 'Press Space to start inspection', touch: 'Tap to start inspection' }
const INSPECTING: Record<InspectionCue, string> = {
  calm: 'Look it over, then hold to start',
  '8': '8 seconds gone',
  '12': '12 seconds gone. Hold to start.',
  late: 'Over time. Hold to start.',
}

type TimerFaceProps = {
  timer: Timer
  /** The result read out for the last solve. */
  resting: string
  inspection?: boolean
  /** Shown instead of the hint between solves, e.g. for a personal best. */
  note?: ReactNode
}

/** The clock. The whole area is the button. */
export const TimerFace = ({ timer, resting, inspection = false, note }: TimerFaceProps) => {
  const { display, phase, cue, press, release, cancel } = timer
  const hint =
    phase === 'inspecting'
      ? { keyboard: INSPECTING[cue], touch: INSPECTING[cue] }
      : phase === 'idle' && inspection
        ? START_INSPECTION
        : HINT[phase]

  return (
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
      aria-label={`Timer. Last time ${resting}. ${hint.keyboard}.`}
    >
      <span ref={display} className="timer__digits" />
      <span className="timer__hint">
        {phase === 'idle' && note ? (
          note
        ) : (
          <>
            <span className="timer__hint-keyboard">{hint.keyboard}</span>
            <span className="timer__hint-touch">{hint.touch}</span>
          </>
        )}
      </span>
    </button>
  )
}
