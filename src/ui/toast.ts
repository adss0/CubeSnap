import { createStore } from './createStore'

export type Toast = { id: number; text: string; action?: { label: string; run: () => void } }

const VISIBLE_MS = 5000
const store = createStore<readonly Toast[]>([])
let nextId = 0

export const useToasts = store.useValue

export const dismissToast = (id: number) => store.set(store.get().filter((toast) => toast.id !== id))

/** Shows a short message. Only the latest is kept, so they never pile up. */
export const showToast = (text: string, action?: Toast['action']) => {
  const id = nextId++
  store.set([{ id, text, action }])
  setTimeout(() => dismissToast(id), VISIBLE_MS)
}
