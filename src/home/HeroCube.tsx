import { useEffect, useMemo, useState } from 'react'
import { CubeStage } from '../components/CubeStage'
import { inverseMove } from '../cube/geometry'
import { parseAlgorithm } from '../cube/moves'
import { statesAlong } from '../cube/state'
import { SOLVED_FACELETS } from '../solve/useCubeSession'
import { prefersReducedMotion } from '../ui/motion'

const SCRAMBLE = parseAlgorithm("R U F' L2 D' B R'")
const SOLUTION = [...SCRAMBLE].reverse().map(inverseMove)
/** Solves itself, then mixes itself up again, for as long as it is on screen. */
const LOOP = [...SOLUTION, ...SCRAMBLE]
const START = statesAlong(SOLVED_FACELETS, SCRAMBLE.map((m) => m.notation)).at(-1)!
const TURN_MS = 760
const PAUSE_MS = 900
const SOLVED_PAUSE_MS = 3600

export const HeroCube = () => {
  const states = useMemo(() => statesAlong(START, LOOP.map((m) => m.notation)), [])
  const [step, setStep] = useState(0)
  const [turn, setTurn] = useState<{ id: number; move: (typeof LOOP)[number] }>()
  const still = prefersReducedMotion()

  useEffect(() => {
    if (still || turn) return
    const pause = step === SOLUTION.length ? SOLVED_PAUSE_MS : PAUSE_MS
    const timer = setTimeout(() => setTurn((last) => ({ id: (last?.id ?? 0) + step + 1, move: LOOP[step] })), pause)
    return () => clearTimeout(timer)
  }, [step, still, turn])

  return (
    <CubeStage
      facelets={states[step]}
      animation={turn}
      durationMs={TURN_MS}
      onAnimationEnd={() => {
        setTurn(undefined)
        setStep((s) => (s + 1) % LOOP.length)
      }}
      floating={!still}
      interaction="orbit"
      label="A Rubik's cube solving itself. Drag to look around."
    />
  )
}
