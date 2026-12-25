import { createStore } from '../ui/createStore'
import { LESSONS } from './lessons'

export const LESSONS_KEY = 'cubesnap:lessons:v1'

/** Keeps the lessons that exist from saved or imported data. */
export const parseLessons = (data: unknown): string[] =>
  Array.isArray(data) ? LESSONS.map((lesson) => lesson.id).filter((id) => data.includes(id)) : []

const load = (): ReadonlySet<string> => {
  try {
    return new Set(parseLessons(JSON.parse(localStorage.getItem(LESSONS_KEY) ?? '[]')))
  } catch {
    return new Set()
  }
}

const store = createStore(load())

export const useFinishedLessons = store.useValue

export const finishLesson = (id: string) => {
  store.set(new Set([...store.get(), id]))
  try {
    localStorage.setItem(LESSONS_KEY, JSON.stringify([...store.get()]))
  } catch {
    // Storage unavailable: progress lasts for this visit only.
  }
}
