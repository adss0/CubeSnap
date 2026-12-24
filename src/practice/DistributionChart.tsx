import type { CSSProperties } from 'react'
import { distribution, type SolveTime } from './stats'

const seconds = (ms: number) => {
  const s = ms / 1000
  return s < 60 ? `${s}` : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`
}

/** How many solves fall in each range. The tallest bar is the usual time, so it alone is accented. */
export const DistributionChart = ({ times }: { times: readonly SolveTime[] }) => {
  const bins = distribution(times)
  const most = Math.max(...bins.map((bin) => bin.count))
  return (
    <ol className="bars" style={{ '--bars': bins.length } as CSSProperties}>
      {bins.map((bin, i) => (
        <li key={bin.from} data-tip={`${seconds(bin.from)} to ${seconds(bin.to)} s: ${bin.count}`}>
          <span className="visually-hidden">
            {seconds(bin.from)} to {seconds(bin.to)} seconds: {bin.count} solves
          </span>
          <i
            data-top={bin.count === most || undefined}
            style={{ '--share': bin.count / most, '--i': i } as CSSProperties}
            aria-hidden="true"
          />
          <span aria-hidden="true">{seconds(bin.from)}</span>
        </li>
      ))}
    </ol>
  )
}
