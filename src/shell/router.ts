import { useSyncExternalStore } from 'react'

export const PAGES = ['home', 'solve', 'scan', 'learn', 'trainer', 'timer', 'stats', 'settings'] as const
export type Page = (typeof PAGES)[number]

/** Hash routes, so every page works on a static host and offline without server rewrites. */
export type Route = { page: Page; param?: string }

const isPage = (value: string): value is Page => (PAGES as readonly string[]).includes(value)

export const parseRoute = (hash: string): Route => {
  const [page = '', param] = hash.replace(/^#\/?/, '').split('/')
  if (!isPage(page)) return { page: 'home' }
  return param ? { page, param: decodeURIComponent(param) } : { page }
}

export const pathTo = (page: Page, param?: string): string => {
  if (page === 'home') return '#/'
  return param ? `#/${page}/${encodeURIComponent(param)}` : `#/${page}`
}

export const navigate = (page: Page, param?: string) => {
  window.location.hash = pathTo(page, param)
}

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export const useRoute = (): Route => {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  return parseRoute(hash)
}
