import { useEffect, useRef, useState } from 'react'
import { ColorPalette } from './components/ColorPalette'
import { ColorSchemeEditor } from './components/ColorSchemeEditor'
import { CubeNet } from './components/CubeNet'
import { SolutionStepper } from './components/SolutionStepper'
import type { Color } from './cube/colors'
import { SOLVE_MODE_LABEL, solve as solveCube, type Segment, type SolveMode } from './cube/solution'
import { faceColorName, useScheme } from './cube/scheme'
import { warmUpSolver } from './cube/solver'
import { applyAlgorithm, colorsFromFacelets, randomColors, solvedColors } from './cube/state'
import { validateColors } from './cube/validate'
import type { Detection } from './scan/colorDetection'
import { Practice } from './practice/Practice'
import { Scanner } from './scan/Scanner'
import { loadSession, saveSession } from './storage'

type Solution = { startFacelets: string; mode: SolveMode; segments: Segment[]; initialStep?: number }

type SolverStatus = 'warming' | 'ready' | 'solving'

type View = 'solve' | 'practice'

const SOLVED_FACELETS = 'UUUUUUUUURRRRRRRRRFFFFFFFFFDDDDDDDDDLLLLLLLLLBBBBBBBBB'

const saved = loadSession()

export const App = () => {
  const [colors, setColors] = useState<Color[]>(() => saved?.colors ?? solvedColors())
  const [brush, setBrush] = useState<Color>('white')
  const [errors, setErrors] = useState<string[]>([])
  const [status, setStatus] = useState<SolverStatus>('warming')
  const [solution, setSolution] = useState<Solution | undefined>(() =>
    saved?.solution && { ...saved.solution, initialStep: saved.solution.step },
  )
  const step = useRef(saved?.solution?.step ?? 0)
  const [scanning, setScanning] = useState(false)
  const [mode, setMode] = useState<SolveMode>(saved?.mode ?? 'fast')
  const [view, setView] = useState<View>('solve')
  useScheme()
  const [uncertain, setUncertain] = useState<ReadonlySet<number>>(new Set())

  useEffect(() => {
    warmUpSolver()
      .then(() => setStatus('ready'))
      .catch((error: unknown) => setErrors([`The solver failed to start: ${String(error)}`]))
  }, [])

  const persist = (stepNow = step.current) => {
    step.current = stepNow
    saveSession({
      colors,
      mode,
      solution: solution && {
        startFacelets: solution.startFacelets,
        mode: solution.mode,
        segments: solution.segments,
        step: stepNow,
      },
    })
  }

  // Writes to localStorage, an external system, whenever the cube or solution changes.
  useEffect(() => {
    persist()
  })

  const paintSticker = (index: number) => {
    setErrors([])
    setUncertain((current) => {
      const next = new Set(current)
      next.delete(index)
      return next
    })
    setColors((current) => current.map((color, i) => (i === index ? brush : color)))
  }

  const resetCube = () => {
    setErrors([])
    setUncertain(new Set())
    setColors(solvedColors())
  }

  const scrambleCube = () => {
    setErrors([])
    setUncertain(new Set())
    setColors([...randomColors()])
  }

  const finishScan = (detection: Detection) => {
    setScanning(false)
    setColors(detection.colors)
    setUncertain(new Set(detection.uncertain))
    const result = validateColors(detection.colors)
    setErrors(result.ok ? [] : result.errors)
  }

  const runSolve = async (facelets: string, chosenMode: SolveMode) => {
    setStatus('solving')
    try {
      const segments = await solveCube(facelets, chosenMode)
      if (segments.length === 0) {
        setErrors(['This cube is already solved.'])
        setSolution(undefined)
        return
      }
      step.current = 0
      setSolution({ startFacelets: facelets, mode: chosenMode, segments })
    } catch (error) {
      setErrors([`Could not solve this cube: ${String(error)}`])
    } finally {
      setStatus('ready')
    }
  }

  const solve = () => {
    const result = validateColors(colors)
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    void runSolve(result.facelets, mode)
  }

  const showScrambleSolution = (scramble: string) => {
    const facelets = applyAlgorithm(SOLVED_FACELETS, scramble)
    setColors(colorsFromFacelets(facelets))
    setUncertain(new Set())
    setErrors([])
    setScanning(false)
    setView('solve')
    void runSolve(facelets, mode)
  }

  const changeSolutionMode = (nextMode: SolveMode) => {
    if (!solution) return
    setMode(nextMode)
    void runSolve(solution.startFacelets, nextMode)
  }

  return (
    <main className="app">
      <header className="app-header">
        <h1>CubeSnap</h1>
        <p className="tagline">Hold your cube with <strong>{faceColorName('U')} on top</strong> and{' '}
          <strong>{faceColorName('F')} facing you</strong>.</p>
        <nav className="segmented app-nav" aria-label="Sections">
          {(['solve', 'practice'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={view === option ? 'segment segment--active' : 'segment'}
              aria-current={view === option ? 'page' : undefined}
              onClick={() => setView(option)}
            >
              {option === 'solve' ? 'Solve' : 'Practice timer'}
            </button>
          ))}
        </nav>
      </header>

      {view === 'practice' ? (
        <Practice onShowSolution={showScrambleSolution} />
      ) : scanning ? (
        <Scanner onComplete={finishScan} onCancel={() => setScanning(false)} />
      ) : solution ? (
        <SolutionStepper
          key={`${solution.startFacelets}-${solution.mode}`}
          startFacelets={solution.startFacelets}
          segments={solution.segments}
          initialStep={solution.initialStep}
          onStepChange={persist}
          mode={solution.mode}
          onModeChange={changeSolutionMode}
          onDone={() => setSolution(undefined)}
        />
      ) : (
        <section className="editor">
          <button type="button" className="scan-button" onClick={() => setScanning(true)}>
            📷 Scan your cube with the camera
          </button>
          <p className="hint">
            {uncertain.size > 0
              ? `Check the ${uncertain.size} outlined sticker${uncertain.size === 1 ? '' : 's'} against your cube. Pick a colour and tap a sticker to fix it.`
              : 'Or pick a colour, then tap stickers to paint your cube. Centres are fixed.'}
          </p>
          <ColorPalette colors={colors} selected={brush} onSelect={setBrush} />
          <CubeNet colors={colors} onStickerClick={paintSticker} uncertain={uncertain} />

          {errors.length > 0 && (
            <ul className="errors" role="alert">
              {errors.map((error) => (
                <li key={error}>{error}</li>
              ))}
            </ul>
          )}

          <div className="mode-switch" role="radiogroup" aria-label="Solve mode">
            {(['fast', 'beginner'] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={mode === option}
                className={mode === option ? 'mode mode--active' : 'mode'}
                onClick={() => setMode(option)}
              >
                {SOLVE_MODE_LABEL[option]}
              </button>
            ))}
          </div>

          <div className="actions">
            <button type="button" onClick={resetCube}>Reset</button>
            <button type="button" onClick={scrambleCube}>Random scramble</button>
            <button type="button" className="primary" onClick={solve} disabled={status !== 'ready'}>
              {status === 'warming' && 'Preparing solver…'}
              {status === 'solving' && 'Solving…'}
              {status === 'ready' && 'Solve'}
            </button>
          </div>
          <ColorSchemeEditor />
        </section>
      )}
    </main>
  )
}
