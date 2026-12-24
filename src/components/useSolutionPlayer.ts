import { useCallback, useEffect, useRef, useState } from 'react'
import { inverseMove } from '../cube/geometry'
import type { Move } from '../cube/moves'
import type { CubeAnimation } from './Cube3D'

type PlayerAnimation = CubeAnimation & { fromStep: number; toStep: number }

const TURN_MS = 430
const HALF_TURN_MS = 620
const AUTOPLAY_PAUSE_MS = 90
/** With animation off, how long each state stays up during playback. */
const STILL_STEP_MS = 700

type PlayerOptions = {
  moves: readonly Move[]
  /** Plays a layer turn for each step. Without it, steps change at once. */
  animate: boolean
  initialStep?: number
  speed?: number
  autoPlay?: boolean
}

/**
 * Drives stepping through a list of moves. `step` only advances once a turn
 * finishes, so the drawn cube and the step always agree.
 */
export const useSolutionPlayer = ({ moves, animate, initialStep = 0, speed = 1, autoPlay = false }: PlayerOptions) => {
  const [step, setStep] = useState(() => Math.min(Math.max(0, initialStep), moves.length))
  const [animation, setAnimation] = useState<PlayerAnimation>()
  const [playRequested, setPlayRequested] = useState(autoPlay)
  const nextId = useRef(0)
  const isFinished = step >= moves.length
  const playing = playRequested && !isFinished

  const goTo = useCallback(
    (from: number, to: number) => {
      setStep(from)
      if (to < 0 || to > moves.length || !animate) {
        setAnimation(undefined)
        setStep(Math.min(Math.max(0, to), moves.length))
        return
      }
      const move = to > from ? moves[from] : inverseMove(moves[to])
      setAnimation({ id: nextId.current++, move, fromStep: from, toStep: to })
    },
    [animate, moves],
  )

  // Pressing again mid-turn completes that turn at once and starts the next, so it never feels stuck.
  const settledStep = animation ? animation.toStep : step

  const advance = useCallback(() => {
    if (settledStep < moves.length) goTo(settledStep, settledStep + 1)
  }, [goTo, moves.length, settledStep])

  const stepForward = useCallback(() => {
    setPlayRequested(false)
    advance()
  }, [advance])

  const stepBack = useCallback(() => {
    setPlayRequested(false)
    if (settledStep > 0) goTo(settledStep, settledStep - 1)
  }, [goTo, settledStep])

  const finishAnimation = useCallback(() => {
    if (!animation) return
    setStep(animation.toStep)
    setAnimation(undefined)
  }, [animation])

  const jumpTo = useCallback((target: number) => {
    setPlayRequested(false)
    setAnimation(undefined)
    setStep(target)
  }, [])

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlayRequested(false)
      return
    }
    if (isFinished) setStep(0)
    setPlayRequested(true)
  }, [isFinished, playing])

  const replay = useCallback(() => {
    setAnimation(undefined)
    setStep(0)
    setPlayRequested(true)
  }, [])

  useEffect(() => {
    if (!playing || animation) return
    const timer = setTimeout(advance, (animate ? AUTOPLAY_PAUSE_MS : STILL_STEP_MS) / speed)
    return () => clearTimeout(timer)
  }, [advance, animate, animation, playing, speed])

  return {
    step,
    isFinished,
    playing,
    animation,
    durationMs: (animation?.move.turn === 'half' ? HALF_TURN_MS : TURN_MS) / speed,
    /** The state to draw: while animating, the layer turns away from the starting state. */
    displayStep: animation ? animation.fromStep : step,
    stepForward,
    stepBack,
    finishAnimation,
    jumpTo,
    togglePlay,
    replay,
  }
}
