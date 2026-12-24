import { useEffect } from 'react'

type StepControls = { stepForward: () => void; stepBack: () => void; togglePlay: () => void }

/** ← and → step, Space plays or pauses. Focused controls keep their own keys. */
export const useStepKeys = ({ stepForward, stepBack, togglePlay }: StepControls) => {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (target.closest('input, textarea, select, dialog, [role="radiogroup"]')) return
      if (event.key === ' ' && target.closest('button, summary, a')) return
      if (event.key === 'ArrowRight') stepForward()
      if (event.key === 'ArrowLeft') stepBack()
      if (event.key === ' ') {
        event.preventDefault()
        togglePlay()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stepBack, stepForward, togglePlay])
}
