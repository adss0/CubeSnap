import { useCallback, useEffect, useMemo, useState } from 'react'
import { CubeNet } from '../components/CubeNet'
import { CubeStage } from '../components/CubeStage'
import type { CameraView } from '../components/cubeScene'
import { useSolutionPlayer } from '../components/useSolutionPlayer'
import { parseMove } from '../cube/moves'
import { SOLVE_MODE_OPTIONS, type Segment, type SolveMode } from '../cube/solution'
import { colorsFromFacelets, statesAlong } from '../cube/state'
import { Icon } from '../ui/Icon'
import { prefersReducedMotion } from '../ui/motion'
import { Segmented } from '../ui/Segmented'
import { MoveDetails } from './MoveDetails'
import { MoveSequence } from './MoveSequence'
import { SolutionSummary } from './SolutionSummary'
import { StageTrack } from './StageTrack'
import { Transport, type Speed } from './Transport'
import { useStepKeys } from './useStepKeys'

type SolutionViewProps = {
  startFacelets: string
  segments: readonly Segment[]
  /** Step to resume at, e.g. after a reload. */
  initialStep: number
  onStepChange: (step: number) => void
  mode: SolveMode
  /** True while the other method is being worked out. */
  switching: boolean
  onModeChange: (mode: SolveMode) => void
  onDone: () => void
}

export const SolutionView = ({
  startFacelets,
  segments,
  initialStep,
  onStepChange,
  mode,
  switching,
  onModeChange,
  onDone,
}: SolutionViewProps) => {
  const moves = useMemo(() => segments.flatMap((segment) => segment.moves.map(parseMove)), [segments])
  /** For each move, the index of the segment it belongs to. */
  const segmentOfStep = useMemo(() => segments.flatMap((segment, index) => segment.moves.map(() => index)), [segments])
  const states = useMemo(() => statesAlong(startFacelets, moves.map((move) => move.notation)), [startFacelets, moves])

  const [flat, setFlat] = useState(false)
  const [speed, setSpeed] = useState<Speed>(1)
  const [view, setView] = useState<CameraView>('front')
  const [resetViewSignal, setResetViewSignal] = useState(0)
  const player = useSolutionPlayer({ moves, animate: !flat && !prefersReducedMotion(), initialStep, speed })
  const { step, isFinished, playing, animation } = player

  useEffect(() => onStepChange(step), [onStepChange, step])
  useStepKeys(player)

  const { finishAnimation } = player
  const showNet = useCallback(() => {
    finishAnimation()
    setFlat(true)
  }, [finishAnimation])

  const segmentIndex = isFinished ? segments.length - 1 : segmentOfStep[step]
  const facelets = states[player.displayStep]
  const currentMove = animation?.move ?? moves[step]

  return (
    <div className="page page--fixed solver">
      <section className="solver__stage" aria-label="Cube">
        <div className="solver__tools">
          <button
            type="button"
            className="icon-btn"
            data-tip="Edit cube"
            aria-label="Back to editing the cube"
            onClick={onDone}
          >
            <Icon name="previous" />
          </button>
          <div className="solver__view-tools">
            <button
              type="button"
              className={flat ? 'icon-btn icon-btn--on' : 'icon-btn'}
              data-tip={flat ? '3D view' : 'Flat view'}
              aria-label="Flat view"
              aria-pressed={flat}
              onClick={() => (flat ? setFlat(false) : showNet())}
            >
              <Icon name="net" />
            </button>
            <button
              type="button"
              className={view === 'below' ? 'icon-btn icon-btn--on' : 'icon-btn'}
              data-tip="Look from below"
              aria-label="Look from below"
              aria-pressed={view === 'below'}
              disabled={flat}
              onClick={() => setView(view === 'below' ? 'front' : 'below')}
            >
              <Icon name="below" />
            </button>
            <button
              type="button"
              className="icon-btn"
              data-tip="Reset view"
              aria-label="Reset view"
              disabled={flat}
              onClick={() => {
                setView('front')
                setResetViewSignal((n) => n + 1)
              }}
            >
              <Icon name="view" />
            </button>
          </div>
        </div>

        <div className="solver__cube">
          {flat ? (
            <CubeNet colors={colorsFromFacelets(facelets)} highlightFace={currentMove?.face} />
          ) : (
            <CubeStage
              facelets={facelets}
              // During playback every layer stays lit, so the brightness does not flicker between moves.
              nextMove={playing ? undefined : currentMove}
              animation={animation}
              durationMs={player.durationMs}
              onAnimationEnd={finishAnimation}
              view={view}
              resetViewSignal={resetViewSignal}
              onUnavailable={showNet}
            />
          )}
        </div>
      </section>

      <aside className="solver__panel" aria-label="Solution">
        <div className="solver__mode" data-busy={switching || undefined}>
          <Segmented label="Solve mode" options={SOLVE_MODE_OPTIONS} value={mode} onChange={onModeChange} />
        </div>
        {segments.length > 1 && (
          <StageTrack segments={segments} step={step} segmentIndex={segmentIndex} onJump={player.jumpTo} />
        )}
        {isFinished ? (
          <SolutionSummary segments={segments} mode={mode} onReplay={player.replay} onDone={onDone} />
        ) : (
          <MoveDetails
            move={moves[step]}
            step={step}
            total={moves.length}
            segment={segments.length > 1 ? segments[segmentIndex] : undefined}
          />
        )}
        <MoveSequence
          moves={moves}
          segments={segments}
          segmentIndex={segmentIndex}
          step={step}
          onJump={player.jumpTo}
        />
      </aside>

      <Transport player={player} total={moves.length} speed={speed} onSpeedChange={setSpeed} />
    </div>
  )
}
