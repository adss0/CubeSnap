import { createStore } from '../ui/createStore'

/** Chromium's install prompt event, which TypeScript's DOM types do not include. */
type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export type InstallState =
  /** Already running as an app. */
  | 'installed'
  /** The browser can show its own install prompt. */
  | 'promptable'
  /** iPhone and iPad: only through Share → Add to Home Screen. */
  | 'ios'
  /** Not offered by this browser, or not yet. */
  | 'manual'

let promptEvent: InstallPromptEvent | undefined

const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || ('standalone' in navigator && navigator.standalone === true)

/** iPadOS reports itself as a Mac, but Macs have no touch screen. */
const isIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1)

const detect = (): InstallState => {
  if (typeof window === 'undefined') return 'manual'
  if (isStandalone()) return 'installed'
  if (promptEvent) return 'promptable'
  return isIos() ? 'ios' : 'manual'
}

const store = createStore<InstallState>(detect())
export const useInstallState = store.useValue

/** Call once at startup: the browser fires its event early and only once. */
export const listenForInstallPrompt = () => {
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    promptEvent = event as InstallPromptEvent
    store.set(detect())
  })
  window.addEventListener('appinstalled', () => {
    promptEvent = undefined
    store.set('installed')
  })
}

export const promptInstall = async () => {
  if (!promptEvent) return
  const event = promptEvent
  promptEvent = undefined
  await event.prompt()
  await event.userChoice
  store.set(detect())
}
