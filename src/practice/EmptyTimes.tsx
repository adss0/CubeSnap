import { pathTo } from '../shell/router'

/** Shown wherever statistics would be, until there is a first solve. */
export const EmptyTimes = () => (
  <div className="empty">
    <span className="empty__digits" aria-hidden="true">
      0.00
    </span>
    <div>
      <h2>No solves yet</h2>
      <p>Time your first solve and your best, averages and progress will show up here.</p>
    </div>
    <a className="btn" href={pathTo('timer')}>
      Open the timer
    </a>
  </div>
)
