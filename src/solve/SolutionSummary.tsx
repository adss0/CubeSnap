import { SOLVE_MODE_LABEL, type Segment, type SolveMode } from '../cube/solution'
import { Icon } from '../ui/Icon'
import { showToast } from '../ui/toast'

type SolutionSummaryProps = {
  segments: readonly Segment[]
  mode: SolveMode
  onReplay: () => void
  onDone: () => void
}

export const SolutionSummary = ({ segments, mode, onReplay, onDone }: SolutionSummaryProps) => {
  const moves = segments.flatMap((segment) => segment.moves)
  const quarterTurns = moves.reduce((sum, move) => sum + (move.endsWith('2') ? 2 : 1), 0)
  const stages = new Set(segments.map((segment) => segment.title)).size

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(moves.join(' '))
      showToast('Moves copied')
    } catch {
      showToast('Could not copy the moves')
    }
  }

  return (
    <div className="summary" role="status">
      <h2>Solved</h2>
      <p className="muted">Your cube should match. If it does not, step back to where it last did.</p>
      <dl className="figures">
        <div>
          <dt>Moves</dt>
          <dd>{moves.length}</dd>
        </div>
        <div>
          <dt>Quarter turns</dt>
          <dd>{quarterTurns}</dd>
        </div>
        <div>
          <dt>{stages > 1 ? 'Stages' : 'Method'}</dt>
          <dd>{stages > 1 ? stages : SOLVE_MODE_LABEL[mode]}</dd>
        </div>
      </dl>
      <div className="summary__actions">
        <button type="button" className="btn btn--primary" onClick={onDone}>
          Solve another
        </button>
        <button type="button" className="btn" onClick={onReplay}>
          Watch again
        </button>
        <button type="button" className="icon-btn" data-tip="Copy moves" aria-label="Copy moves" onClick={() => void copy()}>
          <Icon name="copy" />
        </button>
      </div>
    </div>
  )
}
