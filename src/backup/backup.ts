import { SCHEME_KEY, STANDARD_SCHEME, parseScheme, type Scheme } from '../cube/scheme'
import { LESSONS_KEY, parseLessons } from '../learn/progress'
import { SESSIONS_KEY, parseSessions, type SessionState } from '../practice/sessions'
import { TIMES_KEY, parseTimes, sessionOf, type SolveTime } from '../practice/stats'
import { SESSION_KEY, parseSession, type SavedSession } from '../storage'
import { TRAINER_KEY, parseTrainer, type TrainerRecord } from '../trainer/record'
import { showToast } from '../ui/toast'

/** Everything the app remembers. */
export type AppData = {
  cube?: SavedSession
  scheme: Scheme
  lessons: string[]
  sessions: SessionState
  times: SolveTime[]
  trainer: TrainerRecord
}

type BackupFile = { app: 'cubesnap'; version: 1; savedAt: string; data: AppData }

const VERSION = 1

const parseData = (value: unknown): AppData => {
  const data = (value ?? {}) as Partial<Record<keyof AppData, unknown>>
  return {
    cube: parseSession(data.cube),
    scheme: parseScheme(data.scheme),
    lessons: parseLessons(data.lessons),
    sessions: parseSessions(data.sessions),
    times: parseTimes(data.times),
    trainer: parseTrainer(data.trainer),
  }
}

const KEYS: Record<keyof AppData, string> = {
  cube: SESSION_KEY,
  scheme: SCHEME_KEY,
  lessons: LESSONS_KEY,
  sessions: SESSIONS_KEY,
  times: TIMES_KEY,
  trainer: TRAINER_KEY,
}
const FIELDS = Object.keys(KEYS) as (keyof AppData)[]

const readField = (field: keyof AppData): unknown => {
  try {
    return JSON.parse(localStorage.getItem(KEYS[field]) ?? 'null')
  } catch {
    return null
  }
}

export const readAppData = (): AppData => parseData(Object.fromEntries(FIELDS.map((field) => [field, readField(field)])))

export const toBackup = (data: AppData, now = new Date()): string => {
  const file: BackupFile = { app: 'cubesnap', version: VERSION, savedAt: now.toISOString(), data }
  return JSON.stringify(file, null, 1)
}

/** Reads a backup file. Throws a message meant for the user if it is not one. */
export const fromBackup = (text: string): AppData => {
  let file: Partial<BackupFile> | null
  try {
    file = JSON.parse(text) as Partial<BackupFile> | null
  } catch {
    throw new Error('That file could not be read. Choose a CubeSnap backup, which ends in .json.')
  }
  if (file?.app !== 'cubesnap' || typeof file.data !== 'object') throw new Error('That is not a CubeSnap backup.')
  if (file.version !== VERSION) throw new Error('That backup is from a newer version. Update CubeSnap, then try again.')
  return parseData(file.data)
}

/** Adds the entries that are not there yet, told apart by when they happened. */
const mergeByTime = <T extends { at: number }>(mine: readonly T[], theirs: readonly T[]): T[] => {
  const known = new Set(mine.map((entry) => entry.at))
  return [...mine, ...theirs.filter((entry) => !known.has(entry.at))].sort((a, b) => a.at - b.at)
}

/** History from both sides is kept. The cube and its colours come from the backup. */
export const mergeData = (mine: AppData, theirs: AppData): AppData => {
  const known = new Set(mine.sessions.sessions.map((s) => s.id))
  const sessions = [...mine.sessions.sessions, ...theirs.sessions.sessions.filter((s) => !known.has(s.id))]
  const ids = new Set(sessions.map((s) => s.id))
  return {
    cube: theirs.cube ?? mine.cube,
    scheme: theirs.scheme,
    lessons: [...new Set([...mine.lessons, ...theirs.lessons])],
    sessions: { ...mine.sessions, sessions },
    // A time must never point at a session that is not in the list, or it could not be seen.
    times: mergeByTime(mine.times, theirs.times).map((t) => (ids.has(sessionOf(t)) ? t : { ...t, session: sessions[0].id })),
    trainer: { chosen: theirs.trainer.chosen, times: mergeByTime(mine.trainer.times, theirs.trainer.times) },
  }
}

/** Saves all of it or none of it. */
export const writeAppData = (data: AppData) => {
  const before = FIELDS.map((field) => [KEYS[field], localStorage.getItem(KEYS[field])] as const)
  const put = (key: string, value: string | null) =>
    value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value)
  try {
    for (const field of FIELDS) {
      const value = data[field]
      put(KEYS[field], value === undefined || value === STANDARD_SCHEME ? null : JSON.stringify(value))
    }
  } catch {
    before.forEach(([key, value]) => put(key, value))
    throw new Error('There is not enough storage in this browser to restore that backup.')
  }
}

const RESTORED_FLAG = 'cubesnap:restored'

/** Every part of the app reads its data as it starts, so a reload is the simplest way to show it all. */
export const restoreAndReload = (data: AppData) => {
  writeAppData(mergeData(readAppData(), data))
  sessionStorage.setItem(RESTORED_FLAG, '1')
  window.location.reload()
}

/** Confirms a restore once the app is back. */
export const announceRestore = () => {
  try {
    if (!sessionStorage.getItem(RESTORED_FLAG)) return
    sessionStorage.removeItem(RESTORED_FLAG)
    showToast('Backup restored')
  } catch {
    // No session storage, so nothing was restored either.
  }
}
