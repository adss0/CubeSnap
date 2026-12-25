import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/base.css'
import './styles/ui.css'
import './styles/shell.css'
import './styles/solve.css'
import './styles/scan.css'
import './styles/learn.css'
import './styles/pages.css'
import './styles/trainer.css'
import { announceRestore } from './backup/backup.ts'
import { App } from './shell/App.tsx'
import { listenForInstallPrompt } from './shell/install.ts'

listenForInstallPrompt()
announceRestore()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// Offline support. Only in production builds, so the dev server is never cached.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // The app still works online without it.
    })
  })
}
