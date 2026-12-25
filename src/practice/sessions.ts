import { createStore } from '../ui/createStore'

export type Session = { id: string; name: string }
export type SessionState = { sessions: readonly Session[]; current: string; inspection: boolean }

/** Times saved before sessions existed carry no session, and belong to this one. */
export const MAIN_SESSION = 'main'
const DEFAULT_STATE: SessionState = { sessions: [{ id: MAIN_SESSION, name: 'Main' }], current: MAIN_SESSION, inspection: false }

export const SESSIONS_KEY = 'cubesnap:sessions:v1'

const isSession = (value: unknown): value is Session => {
  const s = value as Partial<Session> | null
  return typeof s?.id === 'string' && typeof s.name === 'string'
}

/** Reads saved sessions, falling back to a single main session for anything unusable. */
export const parseSessions = (value: unknown): SessionState => {
  const data = value as Partial<SessionState> | null
  const found = Array.isArray(data?.sessions) ? data.sessions.filter(isSession) : []
  const sessions = found.filter((s, i) => found.findIndex((other) => other.id === s.id) === i).map(({ id, name }) => ({ id, name }))
  if (sessions.length === 0) return DEFAULT_STATE
  return {
    sessions,
    current: sessions.some((s) => s.id === data?.current) ? data!.current! : sessions[0].id,
    inspection: data?.inspection === true,
  }
}

const load = (): SessionState => {
  try {
    return parseSessions(JSON.parse(localStorage.getItem(SESSIONS_KEY) ?? 'null'))
  } catch {
    return DEFAULT_STATE
  }
}

const store = createStore(load())

export const useSessions = store.useValue
export const getSessions = store.get

const update = (change: Partial<SessionState>) => {
  store.set({ ...store.get(), ...change })
  try {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(store.get()))
  } catch {
    // Storage unavailable: sessions last for this visit only.
  }
}

export const selectSession = (current: string) => update({ current })
export const setInspection = (inspection: boolean) => update({ inspection })

export const addSession = () => {
  const { sessions } = store.get()
  const taken = new Set(sessions.map((s) => s.name))
  let number = sessions.length + 1
  while (taken.has(`Session ${number}`)) number++
  const session = { id: `s${Date.now().toString(36)}`, name: `Session ${number}` }
  update({ sessions: [...sessions, session], current: session.id })
}

export const renameSession = (id: string, name: string) =>
  update({ sessions: store.get().sessions.map((s) => (s.id === id ? { ...s, name } : s)) })

/** Takes a session off the list and returns a way to put it back. The last one always stays. */
export const dropSession = (id: string): (() => void) | undefined => {
  const { sessions, current } = store.get()
  const index = sessions.findIndex((s) => s.id === id)
  if (index === -1 || sessions.length === 1) return undefined
  const rest = sessions.filter((s) => s.id !== id)
  update({ sessions: rest, current: current === id ? rest[0].id : current })
  return () => {
    const now = store.get().sessions
    update({ sessions: [...now.slice(0, index), sessions[index], ...now.slice(index)], current })
  }
}
