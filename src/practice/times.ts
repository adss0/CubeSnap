import { useMemo } from 'react'
import { createStore } from '../ui/createStore'
import { showToast } from '../ui/toast'
import { dropSession, getSessions, useSessions } from './sessions'
import { formatSolve, loadTimes, saveTimes, sessionOf, type Penalty, type SolveTime } from './stats'

/** Every timed solve in every session, oldest first. */
const store = createStore<readonly SolveTime[]>(loadTimes())

export const useAllTimes = store.useValue

/** The solves of the session in use: what the timer, the statistics and the home screen show. */
export const useTimes = (): readonly SolveTime[] => {
  const all = store.useValue()
  const { current } = useSessions()
  return useMemo(() => all.filter((time) => sessionOf(time) === current), [all, current])
}

const update = (times: readonly SolveTime[]) => {
  store.set(times)
  saveTimes(times)
}

const restore = (removed: readonly SolveTime[]) => update([...store.get(), ...removed].sort((a, b) => a.at - b.at))

export const addTime = (time: Omit<SolveTime, 'session'>) => update([...store.get(), { ...time, session: getSessions().current }])

export const setPenalty = (at: number, penalty: Penalty | undefined) =>
  update(store.get().map((time) => (time.at === at ? { ...time, penalty } : time)))

export const removeTime = (time: SolveTime) => {
  update(store.get().filter((t) => t.at !== time.at))
  showToast(`Deleted ${formatSolve(time)}`, { label: 'Undo', run: () => restore([time]) })
}

const takeSessionTimes = (id: string) => {
  const removed = store.get().filter((time) => sessionOf(time) === id)
  update(store.get().filter((time) => sessionOf(time) !== id))
  return removed
}

/** Deletes every time in the session in use. */
export const clearTimes = () => {
  const removed = takeSessionTimes(getSessions().current)
  showToast('Times deleted', { label: 'Undo', run: () => restore(removed) })
}

/** Deletes a session together with its times. */
export const deleteSession = (id: string) => {
  const name = getSessions().sessions.find((s) => s.id === id)?.name
  const putBack = dropSession(id)
  if (!putBack) return
  const removed = takeSessionTimes(id)
  showToast(`Deleted ${name}`, {
    label: 'Undo',
    run: () => {
      putBack()
      restore(removed)
    },
  })
}
