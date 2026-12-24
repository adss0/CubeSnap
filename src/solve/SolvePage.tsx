import { CubeEditor } from './CubeEditor'
import { SolutionView } from './SolutionView'
import type { CubeSession } from './useCubeSession'

export const SolvePage = ({ session }: { session: CubeSession }) => {
  const { solution } = session
  if (!solution) return <CubeEditor session={session} />
  return (
    <SolutionView
      key={`${solution.startFacelets}-${solution.mode}`}
      startFacelets={solution.startFacelets}
      segments={solution.segments}
      initialStep={session.step}
      onStepChange={session.setStep}
      mode={solution.mode}
      switching={session.solving}
      onModeChange={session.changeSolutionMode}
      onDone={session.closeSolution}
    />
  )
}
