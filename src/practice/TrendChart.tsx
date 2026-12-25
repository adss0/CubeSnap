import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { axisTicks } from './axis'
import { formatSolve, formatTime, resultOf, rollingAverage, type SolveTime } from './stats'
import { useWidth } from './useWidth'

const MARGIN = { top: 12, right: 12, bottom: 24, left: 46 }

type TrendChartProps = { times: readonly SolveTime[]; height: number }

/**
 * Each solve as a dot, with the average of 5 as the line that shows where things
 * are heading. DNFs keep their place but have no dot, and break the line where
 * the average is a DNF too. Needs at least one finished solve.
 */
export const TrendChart = ({ times, height }: TrendChartProps) => {
  const [host, width] = useWidth<HTMLDivElement>()
  const [active, setActive] = useState<number>()
  const averages = rollingAverage(times, 5)
  const results = times.map(resultOf)
  const values = results.filter(Number.isFinite)
  const { ticks, min, max } = axisTicks(Math.min(...values), Math.max(...values))

  const innerWidth = Math.max(0, width - MARGIN.left - MARGIN.right)
  const innerHeight = height - MARGIN.top - MARGIN.bottom
  const x = (i: number) => MARGIN.left + (times.length === 1 ? innerWidth / 2 : (i / (times.length - 1)) * innerWidth)
  const y = (ms: number) => MARGIN.top + innerHeight * (1 - (ms - min) / (max - min))
  const hasPoint = (ms: number | undefined): ms is number => ms !== undefined && Number.isFinite(ms)
  const line = averages
    .map((ms, i) => (hasPoint(ms) ? `${hasPoint(averages[i - 1]) ? 'L' : 'M'}${x(i).toFixed(1)},${y(ms).toFixed(1)}` : ''))
    .join('')
  const lastAverage = averages.at(-1)
  const dotRadius = times.length > 120 ? 1.75 : times.length > 50 ? 2.5 : 3.5

  const pointAt = (event: PointerEvent<SVGSVGElement>) => {
    const left = event.currentTarget.getBoundingClientRect().left
    const ratio = (event.clientX - left - MARGIN.left) / Math.max(1, innerWidth)
    setActive(Math.min(times.length - 1, Math.max(0, Math.round(ratio * (times.length - 1)))))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    setActive((i) => Math.min(times.length - 1, Math.max(0, (i ?? times.length - 1) + step)))
  }

  const activeTime = active === undefined ? undefined : times[active]
  const activeAverage = active === undefined ? undefined : averages[active]

  return (
    <div ref={host} className="chart" style={{ height }}>
      {width > 0 && (
        <svg
          width={width}
          height={height}
          tabIndex={0}
          role="img"
          aria-label={`Times for ${times.length} solves. Best ${formatTime(Math.min(...values))}, latest ${formatTime(results.at(-1))}. Use the arrow keys to read each one.`}
          onPointerMove={pointAt}
          onPointerDown={pointAt}
          onPointerLeave={() => setActive(undefined)}
          onKeyDown={onKeyDown}
          onBlur={() => setActive(undefined)}
        >
          {ticks.map((tick) => (
            <g key={tick} className="chart__grid">
              <line x1={MARGIN.left} x2={width - MARGIN.right} y1={y(tick)} y2={y(tick)} />
              <text x={MARGIN.left - 10} y={y(tick)} dy="0.32em" textAnchor="end">
                {formatAxis(tick)}
              </text>
            </g>
          ))}
          <text className="chart__label" x={x(0)} y={height - 4}>
            Solve 1
          </text>
          {times.length > 1 && (
            <text className="chart__label" x={x(times.length - 1)} y={height - 4} textAnchor="end">
              {times.length}
            </text>
          )}
          {active !== undefined && (
            <line className="chart__cursor" x1={x(active)} x2={x(active)} y1={MARGIN.top} y2={MARGIN.top + innerHeight} />
          )}
          <g className="chart__dots">
            {times.map(
              (time, i) =>
                hasPoint(results[i]) && <circle key={time.at} cx={x(i)} cy={y(results[i])} r={i === active ? 5 : dotRadius} />,
            )}
          </g>
          {line && <path className="chart__line" d={line} pathLength={1} />}
          {hasPoint(lastAverage) && (
            <circle className="chart__end" cx={x(times.length - 1)} cy={y(lastAverage)} r="4.5" />
          )}
        </svg>
      )}
      {activeTime && active !== undefined && (
        <div
          className="chart__tip"
          role="status"
          style={{ left: Math.min(Math.max(x(active), 76), width - 76), top: Math.max(0, y(Math.min(resultOf(activeTime), max)) - 14) }}
        >
          <strong>{formatSolve(activeTime)}</strong>
          {activeAverage !== undefined && <span>Average of 5: {formatTime(activeAverage)}</span>}
          <span>{new Date(activeTime.at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
        </div>
      )}
    </div>
  )
}

const formatAxis = (ms: number) => {
  const seconds = ms / 1000
  if (seconds < 60) return `${seconds}s`
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`
}
