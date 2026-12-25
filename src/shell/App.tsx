import { HomePage } from '../home/HomePage'
import { LearnPage } from '../learn/LearnPage'
import { LessonPage } from '../learn/LessonPage'
import { LESSONS } from '../learn/lessons'
import { StatsPage } from '../practice/StatsPage'
import { TimerPage } from '../practice/TimerPage'
import { Scanner } from '../scan/Scanner'
import { SettingsPage } from '../settings/SettingsPage'
import { SolvePage } from '../solve/SolvePage'
import { useCubeSession, type CubeSession } from '../solve/useCubeSession'
import { TrainerRoute } from '../trainer/TrainerRoute'
import { navigate, useRoute, type Route } from './router'
import { Shell } from './Shell'

const PageFor = ({ route, session }: { route: Route; session: CubeSession }) => {
  switch (route.page) {
    case 'home':
      return <HomePage session={session} />
    case 'solve':
      return <SolvePage session={session} />
    case 'scan':
      return (
        <Scanner
          onComplete={(detection) => {
            session.takeScan(detection)
            navigate('solve')
          }}
          onCancel={() => navigate('solve')}
        />
      )
    case 'learn': {
      const lesson = LESSONS.find(({ id }) => id === route.param)
      return lesson ? <LessonPage key={lesson.id} lesson={lesson} /> : <LearnPage />
    }
    case 'trainer':
      return <TrainerRoute param={route.param} />
    case 'timer':
      return (
        <TimerPage
          onShowSolution={(scramble) => {
            session.solveScramble(scramble)
            navigate('solve')
          }}
        />
      )
    case 'stats':
      return <StatsPage />
    case 'settings':
      return <SettingsPage />
  }
}

export const App = () => {
  const route = useRoute()
  const session = useCubeSession()
  return (
    <Shell route={route}>
      <PageFor key={route.page} route={route} session={session} />
    </Shell>
  )
}
