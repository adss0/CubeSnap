import { useCallback, useEffect, useRef, useState } from 'react'
import type { Color } from '../cube/colors'
import { solve as solveCube, type Segment, type SolveMode } from '../cube/solution'
import { warmUpSolver } from '../cube/solver'
import { applyAlgorithm, colorsFromFacelets, randomColors, solvedColors } from '../cube/state'
import { validateColors } from '../cube/validate'
import type { Detection } from '../scan/colorDetection'
import { loadSession, saveSession } from '../storage'

export type Solution = { startFacelets: string; mode: SolveMode; segments: Segment[]; initialStep?: number }

export const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

const NONE: ReadonlySet<number> = new Set()
const saved = loadSession()

/** The cube being worked on: its stickers, its solution, and where you are in it. Saved on every change. */
export const useCubeSession = () => {
  const [colors, setColors] = useState<Color[]>(() => saved?.colors ?? solvedColors())
  const [mode, setMode] = useState<SolveMode>(saved?.mode ?? 'fast')
  const [solution, setSolution] = useState<Solution | undefined>(() => saved?.solution)
  const [step, setStep] = useState(saved?.solution?.step ?? 0)
  const [errors, setErrors] = useState<string[]>([])
  /** Stickers the scan was unsure about. */
  const [uncertain, setUncertain] = useState(NONE)
  const [warming, setWarming] = useState(true)
  const [solving, setSolving] = useState(false)
  /** Only the latest solve may show its result. */
  const latestSolve = useRef(0)

  useEffect(() => {
    warmUpSolver()
      .catch((error: unknown) => setErrors([`The solver failed to start: ${String(error)}`]))
      .finally(() => setWarming(false))
  }, [])

  useEffect(() => {
    saveSession({
      colors,
      mode,
      solution: solution && {
        startFacelets: solution.startFacelets,
        mode: solution.mode,
        segments: solution.segments,
        step,
      },
    })
  }, [colors, mode, solution, step])

  const loadColors = useCallback((next: Color[], unsure = NONE) => {
    latestSolve.current++
    setSolving(false)
    setColors(next)
    setUncertain(unsure)
    setErrors([])
    setSolution(undefined)
  }, [])

  const paint = (index: number, color: Color) => {
    setErrors([])
    setUncertain((current) => new Set([...current].filter((i) => i !== index)))
    setColors((current) => current.map((old, i) => (i === index ? color : old)))
  }

  const runSolve = async (facelets: string, chosenMode: SolveMode) => {
    const id = ++latestSolve.current
    setSolving(true)
    try {
      const segments = await solveCube(facelets, chosenMode)
      if (id !== latestSolve.current) return
      if (segments.length === 0) {
        setErrors(['This cube is already solved.'])
        setSolution(undefined)
        return
      }
      setStep(0)
      setSolution({ startFacelets: facelets, mode: chosenMode, segments })
    } catch (error) {
      if (id === latestSolve.current) setErrors([`Could not solve this cube: ${String(error)}`])
    } finally {
      if (id === latestSolve.current) setSolving(false)
    }
  }

  const solve = () => {
    const result = validateColors(colors)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    setErrors([])
    void runSolve(result.facelets, mode)
  }

  const takeScan = (detection: Detection) => {
    loadColors(detection.colors, new Set(detection.uncertain))
    const result = validateColors(detection.colors)
    if (!result.ok) setErrors(result.errors)
  }

  /** Puts a timer scramble on the cube and solves it. */
  const solveScramble = (scramble: string) => {
    const facelets = applyAlgorithm(SOLVED_FACELETS, scramble)
    loadColors(colorsFromFacelets(facelets))
    void runSolve(facelets, mode)
  }

  const changeSolutionMode = (nextMode: SolveMode) => {
    if (!solution) return
    setMode(nextMode)
    void runSolve(solution.startFacelets, nextMode)
  }

  return {
    colors,
    mode,
    solution,
    step,
    errors,
    uncertain,
    warming,
    solving,
    totalMoves: solution?.segments.reduce((sum, segment) => sum + segment.moves.length, 0) ?? 0,
    paint,
    reset: () => loadColors(solvedColors()),
    scramble: () => loadColors([...randomColors()]),
    setMode,
    setStep,
    solve,
    takeScan,
    solveScramble,
    changeSolutionMode,
    closeSolution: () => setSolution(undefined),
  }
}

export type CubeSession = ReturnType<typeof useCubeSession>
