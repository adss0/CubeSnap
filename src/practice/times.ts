import { createStore } from '../ui/createStore'
import { showToast } from '../ui/toast'
import { formatTime, loadTimes, saveTimes, type SolveTime } from './stats'

/** Every timed solve, oldest first. Shared by the timer, the statistics and the home screen. */
const store = createStore<readonly SolveTime[]>(loadTimes())

export const useTimes = store.useValue

const update = (times: readonly SolveTime[]) => {
  store.set(times)
  saveTimes(times)
}

const restore = (removed: readonly SolveTime[]) => update([...store.get(), ...removed].sort((a, b) => a.at - b.at))

export const addTime = (time: SolveTime) => update([...store.get(), time])

export const removeTime = (time: SolveTime) => {
  update(store.get().filter((t) => t !== time))
  showToast(`Deleted ${formatTime(time.ms)}`, { label: 'Undo', run: () => restore([time]) })
}

export const clearTimes = () => {
  const removed = store.get()
  update([])
  showToast('All times deleted', { label: 'Undo', run: () => restore(removed) })
}
