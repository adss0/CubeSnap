import { useEffect } from 'react'
import { setQuiet } from '../shell/quiet'
import type { Timer } from './useTimer'

const OWN_KEYS = 'a, button:not(.timer), input, select, summary, dialog'

/** Space holds and releases, any key stops, Escape ends inspection. The rest of the app fades while it runs. */
export const useTimerKeys = ({ phase, press, release, cancel, stopInspection }: Timer) => {
  const running = phase === 'running'

  useEffect(() => {
    setQuiet(running)
    return () => setQuiet(false)
  }, [running])

  useEffect(() => {
    const onDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        if (event.key === ' ' && phase !== 'idle') event.preventDefault()
        return
      }
      if (running) {
        event.preventDefault()
        press()
        return
      }
      const target = event.target as HTMLElement
      if (event.key === 'Escape' && !target.closest('dialog')) stopInspection()
      // A focused button or link keeps Space for itself.
      if (event.key !== ' ' || target.closest(OWN_KEYS)) return
      event.preventDefault()
      press()
    }
    const onUp = (event: KeyboardEvent) => {
      if (event.key !== ' ') return
      if (phase === 'holding' || phase === 'ready') event.preventDefault()
      release()
    }
    // After a mouse click, Space should go back to the timer rather than press the same button again.
    const onClick = (event: MouseEvent) => {
      const control = (event.target as HTMLElement).closest<HTMLElement>('button, input[type="checkbox"], label')
      if (event.detail > 0 && control && !control.closest('dialog')) (document.activeElement as HTMLElement | null)?.blur()
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', cancel)
    document.addEventListener('click', onClick)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('click', onClick)
    }
  }, [cancel, phase, press, release, running, stopInspection])
}
