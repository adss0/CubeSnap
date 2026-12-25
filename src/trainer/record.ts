import { createStore } from '../ui/createStore'
import { showToast } from '../ui/toast'
import { formatTime } from '../practice/stats'
import { CASES, findCase, type AlgCase } from './cases'

export type CaseTime = { case: string; ms: number; at: number }
export type TrainerRecord = {
  /** Cases to mix together in practice. */
  chosen: readonly string[]
  times: readonly CaseTime[]
}

export const TRAINER_KEY = 'cubesnap:trainer:v1'
/** Enough for the averages, without growing for ever. */
const KEPT_PER_CASE = 100
const RECENT = 5

const keepRecent = (times: readonly CaseTime[]): CaseTime[] => {
  const seen = new Map<string, number>()
  return [...times]
    .reverse()
    .filter((time) => {
      const count = (seen.get(time.case) ?? 0) + 1
      seen.set(time.case, count)
      return count <= KEPT_PER_CASE
    })
    .reverse()
}

/** Keeps the usable parts of saved or imported data. New users start with every case chosen. */
export const parseTrainer = (value: unknown): TrainerRecord => {
  const data = value as Partial<TrainerRecord> | null
  const times = Array.isArray(data?.times)
    ? data.times.flatMap((t): CaseTime[] =>
        findCase(t?.case) && Number.isFinite(t.ms) && Number.isFinite(t.at) ? [{ case: t.case, ms: t.ms, at: t.at }] : [],
      )
    : []
  const { chosen } = data ?? {}
  return {
    chosen: CASES.map((c) => c.id).filter((id) => !Array.isArray(chosen) || chosen.includes(id)),
    times: keepRecent(times),
  }
}

const load = (): TrainerRecord => {
  try {
    return parseTrainer(JSON.parse(localStorage.getItem(TRAINER_KEY) ?? 'null'))
  } catch {
    return parseTrainer(null)
  }
}

const store = createStore(load())
export const useTrainerRecord = store.useValue

const update = (record: TrainerRecord) => {
  store.set(record)
  try {
    localStorage.setItem(TRAINER_KEY, JSON.stringify(record))
  } catch {
    // Storage unavailable: practice lasts for this visit only.
  }
}

export const setChosen = (ids: readonly string[], chosen: boolean) => {
  const record = store.get()
  const next = new Set(record.chosen)
  for (const id of ids) {
    if (chosen) next.add(id)
    else next.delete(id)
  }
  update({ ...record, chosen: CASES.map((c) => c.id).filter((id) => next.has(id)) })
}

export const addCaseTime = (algCase: AlgCase, ms: number) => {
  const time: CaseTime = { case: algCase.id, ms, at: Date.now() }
  const record = store.get()
  update({ ...record, times: keepRecent([...record.times, time]) })
  showToast(`${algCase.name}: ${formatTime(ms)}`, {
    label: 'Undo',
    run: () => update({ ...store.get(), times: store.get().times.filter((t) => t.at !== time.at) }),
  })
}

export type CaseStats = { count: number; best?: number; recent?: number }

/** How a case is going: the best time, and the mean of the last five. */
export const caseStats = (times: readonly CaseTime[], id: string): CaseStats => {
  const all = times.filter((t) => t.case === id).map((t) => t.ms)
  if (all.length === 0) return { count: 0 }
  const recent = all.slice(-RECENT)
  return { count: all.length, best: Math.min(...all), recent: recent.reduce((sum, ms) => sum + ms, 0) / recent.length }
}

const NEW_CASE_WEIGHT = 2.5
const LIGHTEST = 0.4
const HEAVIEST = 3

/**
 * Picks what to practise next. New cases and slow ones come up more often, and
 * the same case never comes twice in a row unless it is the only one.
 */
export const pickCase = (
  cases: readonly AlgCase[],
  times: readonly CaseTime[],
  previous?: string,
  random: () => number = Math.random,
): AlgCase => {
  const pool = cases.length > 1 ? cases.filter((c) => c.id !== previous) : cases
  const recents = pool.map((c) => caseStats(times, c.id).recent)
  const known = recents.filter((ms) => ms !== undefined)
  const usual = known.reduce((sum, ms) => sum + ms, 0) / known.length
  const weights = recents.map((ms) =>
    ms === undefined ? NEW_CASE_WEIGHT : Math.min(HEAVIEST, Math.max(LIGHTEST, (ms / usual) ** 2)),
  )
  let left = random() * weights.reduce((sum, weight) => sum + weight, 0)
  return pool.find((_, i) => (left -= weights[i]) < 0) ?? pool[pool.length - 1]
}
