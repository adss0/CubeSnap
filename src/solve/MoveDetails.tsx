import { describeMove, type Move } from '../cube/moves'
import type { Segment } from '../cube/solution'
import { Icon } from '../ui/Icon'

type MoveDetailsProps = {
  move: Move
  step: number
  total: number
  /** The part this move belongs to, in beginner mode. */
  segment?: Segment
}

/** What to do now: the move in notation and in words, plus why, in beginner mode. */
export const MoveDetails = ({ move, step, total, segment }: MoveDetailsProps) => (
  <div className="move-details">
    {segment && (
      <div className="move-details__part">
        <h2>{segment.detail}</h2>
        {segment.explanation && (
          <details className="disclosure">
            <summary>
              <Icon name="next" size={14} />
              How this stage works
            </summary>
            <p className="muted">
              {segment.goal} {segment.explanation}
            </p>
          </details>
        )}
      </div>
    )}
    <div className="move-details__now" aria-live="polite">
      <p className="move-details__count num">
        Move {step + 1} of {total}
      </p>
      <p key={step} className="move-details__notation">
        {move.notation}
      </p>
      <p className="move-details__words">{describeMove(move)}</p>
    </div>
  </div>
)
