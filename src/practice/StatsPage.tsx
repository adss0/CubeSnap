import { useState } from 'react'
import { pathTo } from '../shell/router'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Icon } from '../ui/Icon'
import { Segmented } from '../ui/Segmented'
import { ActivityGrid } from './ActivityGrid'
import { DistributionChart } from './DistributionChart'
import { EmptyTimes } from './EmptyTimes'
import { SessionPicker } from './SessionPicker'
import { SolveDialog } from './SolveDialog'
import { averageOf, bestTime, formatSolve, formatTime, meanTime, resultOf } from './stats'
import { clearTimes, removeTime, useTimes } from './times'
import { TrendChart } from './TrendChart'

type Range = '25' | '100' | 'all'
const RANGES: readonly { value: Range; label: string }[] = [
  { value: '25', label: 'Last 25' },
  { value: '100', label: 'Last 100' },
  { value: 'all', label: 'All' },
]
const HISTORY_PAGE = 20

export const StatsPage = () => {
  const times = useTimes()
  const [range, setRange] = useState<Range>('100')
  const [shown, setShown] = useState(HISTORY_PAGE)
  const [confirming, setConfirming] = useState(false)
  const [openAt, setOpenAt] = useState<number>()
  const open = times.find((time) => time.at === openAt)
  const best = bestTime(times)
  const inRange = range === 'all' ? times : times.slice(-Number(range))
  const hasFinished = bestTime(inRange) !== undefined

  if (times.length === 0) {
    return (
      <div className="page">
        <header className="page-head">
          <h1>Statistics</h1>
          <SessionPicker />
        </header>
        <EmptyTimes />
      </div>
    )
  }

  return (
    <div className="page stats-page">
      <header className="page-head">
        <h1>Statistics</h1>
        <div className="page-head__actions">
          <SessionPicker />
          <a className="btn not-phone" href={pathTo('timer')}>
            <Icon name="timer" />
            Timer
          </a>
        </div>
      </header>

      <dl className="stats-page__figures">
        <div>
          <dt>Personal best</dt>
          <dd>{formatTime(best)}</dd>
        </div>
        <div>
          <dt>Average of 5</dt>
          <dd>{formatTime(averageOf(times, 5))}</dd>
        </div>
        <div>
          <dt>Average of 12</dt>
          <dd>{formatTime(averageOf(times, 12))}</dd>
        </div>
        <div>
          <dt>Mean</dt>
          <dd>{formatTime(meanTime(times))}</dd>
        </div>
        <div>
          <dt>Solves</dt>
          <dd>{times.length}</dd>
        </div>
      </dl>

      <section className="stats-page__trend" aria-labelledby="trend-title">
        <header>
          <div>
            <h2 id="trend-title">Progress</h2>
            <p className="legend">
              <span>
                <i className="legend__dot" /> Each solve
              </span>
              <span>
                <i className="legend__line" /> Average of 5
              </span>
            </p>
          </div>
          <Segmented label="Solves shown" options={RANGES} value={range} onChange={setRange} />
        </header>
        {hasFinished ? (
          <TrendChart key={range} times={inRange} height={300} />
        ) : (
          <p className="muted">No finished solves here yet.</p>
        )}
      </section>

      <div className="stats-page__pair">
        <section aria-labelledby="spread-title">
          <h2 id="spread-title">Spread</h2>
          <p className="muted">Solves by time, in seconds</p>
          {hasFinished && <DistributionChart times={inRange} />}
        </section>
        <section aria-labelledby="activity-title">
          <h2 id="activity-title">Activity</h2>
          <p className="muted">Solves per day, last 20 weeks</p>
          <ActivityGrid times={times} weeks={20} />
        </section>
      </div>

      <section className="history" aria-labelledby="history-title">
        <header>
          <h2 id="history-title">History</h2>
          <button type="button" className="text-btn" onClick={() => setConfirming(true)}>
            Delete all
          </button>
        </header>
        <ol>
          {[...times]
            .reverse()
            .slice(0, shown)
            .map((time, i) => (
              <li key={time.at}>
                <span className="history__number">{times.length - i}</span>
                <button type="button" className="history__time" onClick={() => setOpenAt(time.at)} aria-label={`Edit ${formatSolve(time)}`}>
                  {formatSolve(time)}
                  {resultOf(time) === best && <em>Best</em>}
                </button>
                <span className="history__scramble">{time.scramble}</span>
                <time dateTime={new Date(time.at).toISOString()}>
                  {new Date(time.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}
                </time>
                <button type="button" className="icon-btn" aria-label={`Delete ${formatSolve(time)}`} onClick={() => removeTime(time)}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
        </ol>
        {shown < times.length && (
          <button type="button" className="btn" onClick={() => setShown(shown + HISTORY_PAGE * 2)}>
            Show more
          </button>
        )}
      </section>

      {open && <SolveDialog time={open} onClose={() => setOpenAt(undefined)} />}
      {confirming && (
        <ConfirmDialog
          title={`Delete all ${times.length} times?`}
          body="This session's best, averages and history will be cleared from this device."
          confirmLabel="Delete all"
          onConfirm={clearTimes}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  )
}
