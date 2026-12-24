import { activityByDay, type SolveTime } from './stats'

const LEVELS = [1, 5, 12, 25]
const levelOf = (count: number) => LEVELS.filter((min) => count >= min).length

type ActivityGridProps = { times: readonly SolveTime[]; weeks: number }

/** One tile per day, a column per week. */
export const ActivityGrid = ({ times, weeks }: ActivityGridProps) => {
  const days = activityByDay(times, weeks)
  const active = days.filter((day) => day.count > 0).length
  return (
    <div className="activity">
      <ol role="img" aria-label={`Solved on ${active} of the last ${days.length} days`}>
        {days.map(({ date, count }) => (
          <li
            key={date.getTime()}
            data-level={levelOf(count)}
            data-tip={`${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}: ${count} solve${count === 1 ? '' : 's'}`}
          />
        ))}
      </ol>
      <p aria-hidden="true">
        Fewer
        {[0, 1, 2, 3, 4].map((level) => (
          <i key={level} data-level={level} />
        ))}
        More
      </p>
    </div>
  )
}
