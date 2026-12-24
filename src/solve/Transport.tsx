import type { CSSProperties } from 'react'
import type { useSolutionPlayer } from '../components/useSolutionPlayer'
import { Icon } from '../ui/Icon'

const SPEEDS = [0.5, 1, 1.5, 2, 3] as const
export type Speed = (typeof SPEEDS)[number]

type TransportProps = {
  player: ReturnType<typeof useSolutionPlayer>
  total: number
  speed: Speed
  onSpeedChange: (speed: Speed) => void
}

/** Playback controls, with the whole solution's progress along the top edge. */
export const Transport = ({ player, total, speed, onSpeedChange }: TransportProps) => {
  const { step, playing, isFinished } = player
  const nextSpeed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]

  return (
    <div className="transport">
      <div
        className="transport__progress"
        role="progressbar"
        aria-label="Solution progress"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={step}
        style={{ '--progress': step / total } as CSSProperties}
      />
      <button
        type="button"
        className="icon-btn"
        data-tip="Back to the start"
        aria-label="Back to the start"
        onClick={() => player.jumpTo(0)}
        disabled={step === 0}
      >
        <Icon name="start" />
      </button>
      <div className="transport__main">
        <button type="button" className="icon-btn" aria-label="Previous move" onClick={player.stepBack} disabled={step === 0}>
          <Icon name="previous" size={24} />
        </button>
        <button
          type="button"
          className="transport__play"
          aria-label={playing ? 'Pause' : isFinished ? 'Play again' : 'Play'}
          onClick={player.togglePlay}
        >
          <Icon name={playing ? 'pause' : 'play'} size={24} />
        </button>
        <button type="button" className="btn btn--primary transport__next" onClick={player.stepForward} disabled={isFinished}>
          Next
          <Icon name="next" />
        </button>
      </div>
      <button
        type="button"
        className="icon-btn transport__speed num"
        data-tip="Playback speed"
        aria-label={`Playback speed ${speed} times. Change to ${nextSpeed}.`}
        onClick={() => onSpeedChange(nextSpeed)}
      >
        {speed}×
      </button>
    </div>
  )
}
