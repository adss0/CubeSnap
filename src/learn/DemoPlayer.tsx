import { useEffect, useMemo, useRef } from 'react'
import { CubeStage } from '../components/CubeStage'
import { useSolutionPlayer } from '../components/useSolutionPlayer'
import { useStepKeys } from '../solve/useStepKeys'
import { Icon } from '../ui/Icon'
import { prefersReducedMotion } from '../ui/motion'
import { buildDemo } from './demo'
import type { Demo } from './lessons'

/** Slower than the solver: here the point is to see where each piece goes. */
const DEMO_SPEED = 0.6

/** Plays one worked example. It runs once by itself, then waits for you to step or replay. */
export const DemoPlayer = ({ demo }: { demo: Demo }) => {
  const { moves, frames } = useMemo(() => buildDemo(demo), [demo])
  const animate = !prefersReducedMotion()
  const player = useSolutionPlayer({ moves, animate, speed: DEMO_SPEED, autoPlay: animate })
  const { step, playing, isFinished, animation } = player
  const frame = frames[player.displayStep]
  const strip = useRef<HTMLOListElement>(null)
  useStepKeys(player)

  // Long demos do not fit on a phone, so the strip follows the current move.
  useEffect(() => {
    const list = strip.current
    const chip = list?.children[Math.min(step, moves.length - 1)] as HTMLElement | undefined
    if (!list || !chip) return
    list.scrollTo({ left: chip.offsetLeft - list.offsetLeft - list.clientWidth / 2 + chip.offsetWidth / 2, behavior: 'smooth' })
  }, [moves.length, step])

  return (
    <section className="lesson__stage" aria-label="Demonstration">
      <div className="lesson__cube">
        <CubeStage
          facelets={frame.facelets}
          mask={frame.mask}
          nextMove={playing || isFinished ? undefined : (animation?.move ?? moves[step])}
          animation={animation}
          durationMs={player.durationMs}
          onAnimationEnd={player.finishAnimation}
          view={demo.view}
          interaction="orbit"
          label="3D demonstration. Drag sideways to look around."
        />
      </div>
      <div className="demo-moves">
        <button
          type="button"
          className="icon-btn"
          aria-label={playing ? 'Pause' : isFinished ? 'Replay' : 'Play'}
          onClick={isFinished ? player.replay : player.togglePlay}
        >
          <Icon name={playing ? 'pause' : isFinished ? 'retry' : 'play'} />
        </button>
        <ol ref={strip}>
          {moves.map((move, i) => (
            <li key={i}>
              <button
                type="button"
                data-state={i < step ? 'done' : i === step ? 'current' : 'ahead'}
                aria-label={`Go to move ${i + 1}: ${move.notation}`}
                onClick={() => player.jumpTo(i)}
              >
                {move.notation}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
