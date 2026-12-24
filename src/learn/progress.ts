import { createStore } from '../ui/createStore'
import { LESSONS } from './lessons'

const KEY = 'cubesnap:lessons:v1'

const load = (): ReadonlySet<string> => {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return new Set(Array.isArray(data) ? data.filter((id) => LESSONS.some((lesson) => lesson.id === id)) : [])
  } catch {
    return new Set()
  }
}

const store = createStore(load())

export const useFinishedLessons = store.useValue

export const finishLesson = (id: string) => {
  store.set(new Set([...store.get(), id]))
  try {
    localStorage.setItem(KEY, JSON.stringify([...store.get()]))
  } catch {
    // Storage unavailable: progress lasts for this visit only.
  }
}
