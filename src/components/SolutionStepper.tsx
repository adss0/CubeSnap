import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { describeMove, parseMove } from '../cube/moves'
import { SOLVE_MODE_LABEL, type Segment, type SolveMode } from '../cube/solution'
import { colorsFromFacelets, statesAlong } from '../cube/state'
import { CubeNet } from './CubeNet'
import { FallbackBoundary } from './FallbackBoundary'
import { useSolutionPlayer } from './useSolutionPlayer'

const Cube3D = lazy(() => import('./Cube3D').then((module) => ({ default: module.Cube3D })))

type View = '3d' | 'net'

const MOVE_DURATION_MS = 450

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

type SolutionStepperProps = {
  startFacelets: string
  segments: readonly Segment[]
  /** Step to resume at, e.g. after a reload. */
  initialStep?: number
  onStepChange?: (step: number) => void
  mode: SolveMode
  onModeChange: (mode: SolveMode) => void
  onDone: () => void
}

export const SolutionStepper = ({
  startFacelets,
  segments,
  initialStep = 0,
  onStepChange,
  mode,
  onModeChange,
  onDone,
}: SolutionStepperProps) => {
  const moves = useMemo(() => segments.flatMap((segment) => segment.moves.map(parseMove)), [segments])
  /** For each move, the index of the segment it belongs to. */
  const segmentOfStep = useMemo(
    () => segments.flatMap((segment, index) => segment.moves.map(() => index)),
    [segments],
  )
  const states = useMemo(
    () => statesAlong(startFacelets, moves.map((move) => move.notation)),
    [startFacelets, moves],
  )
  const [view, setView] = useState<View>('3d')
  const [resetViewSignal, setResetViewSignal] = useState(0)
  const animate = view === '3d' && !prefersReducedMotion()
  const player = useSolutionPlayer(moves, animate, initialStep)
  const { step, isFinished, playing, animation, displayStep } = player

  useEffect(() => {
    onStepChange?.(step)
  }, [onStepChange, step])
  const currentMove = animation?.move ?? moves[step]
  const segment = isFinished ? undefined : segments[segmentOfStep[step]]
  const showSegments = segments.length > 1
  /** First move index of each segment. */
  const segmentStarts = useMemo(() => {
    const starts: number[] = []
    let total = 0
    for (const s of segments) {
      starts.push(total)
      total += s.moves.length
    }
    return starts
  }, [segments])
  const visibleSegment = isFinished ? segments.length - 1 : segmentOfStep[step]
  const visibleMoves = showSegments
    ? moves
        .map((move, i) => ({ move, i }))
        .filter(({ i }) => segmentOfStep[i] === visibleSegment)
    : moves.map((move, i) => ({ move, i }))
  /** Stages in order, each with the segment it starts at. */
  const stages = useMemo(
    () =>
      segments.flatMap((s, index) =>
        index === 0 || segments[index - 1].title !== s.title ? [{ title: s.title, firstSegment: index }] : [],
      ),
    [segments],
  )

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (target.closest('input, textarea, select, [contenteditable="true"]')) return
      // Space on a focused button should press that button, not play/pause.
      if (event.key === ' ' && target.closest('button, summary')) return
      if (event.key === 'ArrowRight') player.stepForward()
      if (event.key === 'ArrowLeft') player.stepBack()
      if (event.key === ' ') {
        event.preventDefault()
        player.togglePlay()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [player])

  return (
    <section className="stepper">
      <div className="segmented mode-toggle" role="radiogroup" aria-label="Solve mode">
        {(['fast', 'beginner'] as const).map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={mode === option}
            className={mode === option ? 'segment segment--active' : 'segment'}
            onClick={() => mode !== option && onModeChange(option)}
          >
            {SOLVE_MODE_LABEL[option]}
          </button>
        ))}
      </div>

      {showSegments && (
        <ol className="stage-list" aria-label="Stages">
          {stages.map((stage, index) => {
            const current = segments[visibleSegment].title === stage.title
            const done = !current && segmentStarts[stage.firstSegment] < step
            return (
              <li key={stage.title}>
                <button
                  type="button"
                  className={['stage-pill', current ? 'stage-pill--current' : '', done ? 'stage-pill--done' : ''].join(' ')}
                  title={stage.title}
                  aria-label={stage.title}
                  aria-current={current ? 'step' : undefined}
                  onClick={() => player.jumpTo(segmentStarts[stage.firstSegment])}
                >
                  {index + 1}
                </button>
              </li>
            )
          })}
        </ol>
      )}

      <ol className="move-list" aria-label={showSegments ? 'Moves in this part' : 'All moves'}>
        {visibleMoves.map(({ move, i }) => (
          <li key={i}>
            <button
              type="button"
              className={[
                'move-chip',
                i < step ? 'move-chip--done' : '',
                i === step ? 'move-chip--current' : '',
              ].join(' ')}
              onClick={() => player.jumpTo(i)}
            >
              {move.notation}
            </button>
          </li>
        ))}
      </ol>

      <div className="step-card" aria-live="polite">
        {isFinished ? (
          <>
            <p className="step-count">All {moves.length} moves done</p>
            <h2>Solved! 🎉</h2>
          </>
        ) : (
          <>
            {showSegments && segment && (
              <div className="segment-info">
                <p className="segment-title">{segment.title}</p>
                <p className="segment-detail">{segment.detail}</p>
                {segment.goal && <p className="segment-goal">{segment.goal}</p>}
                {segment.explanation && (
                  <details>
                    <summary>How this stage works</summary>
                    <p>{segment.explanation}</p>
                  </details>
                )}
              </div>
            )}
            <p className="step-count">
              Move {step + 1} of {moves.length}
            </p>
            <h2 className="step-notation">{moves[step].notation}</h2>
            <p>{describeMove(moves[step])}</p>
          </>
        )}
      </div>

      <div className="view-bar">
        <div className="segmented" role="radiogroup" aria-label="Cube view">
          {(['3d', 'net'] as const).map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={view === option}
              className={view === option ? 'segment segment--active' : 'segment'}
              onClick={() => setView(option)}
            >
              {option === '3d' ? '3D' : 'Net'}
            </button>
          ))}
        </div>
        {view === '3d' && (
          <button type="button" className="link-button" onClick={() => setResetViewSignal((n) => n + 1)}>
            Reset view
          </button>
        )}
      </div>

      {view === '3d' ? (
        <FallbackBoundary
          fallback={<CubeNet colors={colorsFromFacelets(states[step])} highlightFace={moves[step]?.face} />}
          onError={() => {
            player.finishAnimation()
            setView('net')
          }}
        >
        <Suspense fallback={<CubeNet colors={colorsFromFacelets(states[displayStep])} />}>
          <Cube3D
            facelets={states[displayStep]}
            animation={animation}
            durationMs={MOVE_DURATION_MS}
            onAnimationEnd={player.finishAnimation}
            highlightFace={currentMove?.face}
            resetViewSignal={resetViewSignal}
          />
        </Suspense>
        </FallbackBoundary>
      ) : (
        <CubeNet colors={colorsFromFacelets(states[displayStep])} highlightFace={currentMove?.face} />
      )}

      <div className="actions">
        <button type="button" onClick={player.stepBack} disabled={step === 0 || animation !== undefined}>
          ← Previous
        </button>
        <button type="button" onClick={player.togglePlay} aria-pressed={playing}>
          {playing ? '❚❚ Pause' : '▶ Play'}
        </button>
        {isFinished ? (
          <button type="button" className="primary" onClick={onDone}>
            Solve another
          </button>
        ) : (
          <button type="button" className="primary" onClick={player.stepForward} disabled={animation !== undefined}>
            Done, next →
          </button>
        )}
      </div>
      <p className="hint">
        The highlighted layer is the one to turn. Drag the cube to look around. Keys: ← → to step, Space to play/pause.
      </p>
    </section>
  )
}
