import { createStore } from '../ui/createStore'

/** True while the timer runs: the shell fades everything but the clock. */
const store = createStore(false)

export const useQuiet = store.useValue
export const setQuiet = (quiet: boolean) => {
  if (store.get() !== quiet) store.set(quiet)
}
