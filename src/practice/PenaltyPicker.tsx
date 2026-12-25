import { Segmented } from '../ui/Segmented'
import type { Penalty, SolveTime } from './stats'
import { setPenalty } from './times'

const OPTIONS: readonly { value: Penalty | 'none'; label: string }[] = [
  { value: 'none', label: 'OK' },
  { value: '+2', label: '+2' },
  { value: 'dnf', label: 'DNF' },
]

export const PenaltyPicker = ({ time }: { time: SolveTime }) => (
  <Segmented
    label="Penalty"
    options={OPTIONS}
    value={time.penalty ?? 'none'}
    onChange={(value) => setPenalty(time.at, value === 'none' ? undefined : value)}
  />
)
