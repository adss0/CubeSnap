import type { Segment } from '../cube/solution'

type StageTrackProps = {
  segments: readonly Segment[]
  step: number
  segmentIndex: number
  onJump: (step: number) => void
}

/** Beginner mode's stages as a row of tiles. Each one jumps to the start of its stage. */
export const StageTrack = ({ segments, step, segmentIndex, onJump }: StageTrackProps) => {
  const stages: { title: string; start: number }[] = []
  let total = 0
  for (const segment of segments) {
    if (stages.at(-1)?.title !== segment.title) stages.push({ title: segment.title, start: total })
    total += segment.moves.length
  }
  const currentTitle = segments[segmentIndex].title

  return (
    <div className="stage-track">
      <ol>
        {stages.map((stage, index) => {
          const end = stages[index + 1]?.start ?? total
          const current = stage.title === currentTitle && step < total
          return (
            <li key={stage.title}>
              <button
                type="button"
                data-state={step >= end ? 'done' : current ? 'current' : 'ahead'}
                aria-label={stage.title}
                aria-current={current ? 'step' : undefined}
                onClick={() => onJump(stage.start)}
              />
            </li>
          )
        })}
      </ol>
      <p>{currentTitle}</p>
    </div>
  )
}
