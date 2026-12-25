import { Dialog } from '../ui/Dialog'
import { PenaltyPicker } from './PenaltyPicker'
import { formatSolve, type SolveTime } from './stats'
import { removeTime } from './times'

/** One solve: its scramble, a penalty, or delete it. */
export const SolveDialog = ({ time, onClose }: { time: SolveTime; onClose: () => void }) => (
  <Dialog title={formatSolve(time)} onClose={onClose}>
    <p>{new Date(time.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</p>
    {time.scramble && <p className="solve-dialog__scramble">{time.scramble}</p>}
    <PenaltyPicker time={time} />
    <div className="dialog__actions">
      <button
        type="button"
        className="btn"
        onClick={() => {
          removeTime(time)
          onClose()
        }}
      >
        Delete
      </button>
      <button type="button" className="btn btn--primary" onClick={onClose}>
        Done
      </button>
    </div>
  </Dialog>
)
