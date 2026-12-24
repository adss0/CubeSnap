import { useEffect, useRef } from 'react'
import type { Move } from '../cube/moves'
import type { Segment } from '../cube/solution'

type MoveSequenceProps = {
  moves: readonly Move[]
  segments: readonly Segment[]
  segmentIndex: number
  step: number
  onJump: (step: number) => void
}

/** Every move, split into parts in beginner mode. Keeps the current move in view. */
export const MoveSequence = ({ moves, segments, segmentIndex, step, onJump }: MoveSequenceProps) => {
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = list.current
    const current = box?.querySelector<HTMLElement>('[aria-current]')
    if (!box || !current) return
    // Scrolls only this box. scrollIntoView would move the whole page on phones.
    const offset = current.getBoundingClientRect().top - box.getBoundingClientRect().top
    box.scrollTo({ top: box.scrollTop + offset - box.clientHeight / 2 + current.clientHeight / 2, behavior: 'smooth' })
  }, [step])

  const starts = segments.map((_, i) => segments.slice(0, i).reduce((sum, s) => sum + s.moves.length, 0))

  return (
    <div ref={list} className="sequence" role="group" aria-label="All moves" tabIndex={-1}>
      {segments.map((segment, index) => (
        <section key={index} data-current={index === segmentIndex || undefined}>
          {segments.length > 1 && <h3>{segment.detail}</h3>}
          <ol>
            {segment.moves.map((_, offset) => {
              const i = starts[index] + offset
              return (
                <li key={i}>
                  <button
                    type="button"
                    data-state={i < step ? 'done' : i === step ? 'current' : 'ahead'}
                    aria-current={i === step ? 'step' : undefined}
                    aria-label={`Move ${i + 1}: ${moves[i].notation}`}
                    onClick={() => onJump(i)}
                  >
                    {moves[i].notation}
                  </button>
                </li>
              )
            })}
          </ol>
        </section>
      ))}
    </div>
  )
}
