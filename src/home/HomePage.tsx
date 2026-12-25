import { useScheme, inSchemeWords } from '../cube/scheme'
import { LessonGlyph } from '../learn/LessonGlyph'
import { LESSONS } from '../learn/lessons'
import { useFinishedLessons } from '../learn/progress'
import { EmptyTimes } from '../practice/EmptyTimes'
import { averageOf, bestTime, formatTime } from '../practice/stats'
import { useSessions } from '../practice/sessions'
import { useTimes } from '../practice/times'
import { TrendChart } from '../practice/TrendChart'
import { pathTo } from '../shell/router'
import type { CubeSession } from '../solve/useCubeSession'
import { BrandMark, Icon } from '../ui/Icon'
import { HeroCube } from './HeroCube'

const RECENT_SOLVES = 30

export const HomePage = ({ session }: { session: CubeSession }) => (
  <div className="page home">
    <header className="home__bar only-phone">
      <span>
        <BrandMark size={26} />
        CubeSnap
      </span>
      <a className="icon-btn" href={pathTo('settings')} aria-label="Settings">
        <Icon name="settings" size={22} />
      </a>
    </header>

    <section className="hero">
      <div className="hero__text">
        <h1>Let’s solve something.</h1>
        <p>Scan, solve and improve your Rubik’s Cube skills with CubeSnap.</p>
        <div className="hero__actions">
          <a className="btn btn--primary btn--large" href={pathTo('scan')}>
            <Icon name="scan" />
            Start scanning
          </a>
          <a className="btn btn--large" href={pathTo('learn')}>
            Learn more
          </a>
        </div>
      </div>
      <div className="hero__cube">
        <HeroCube />
      </div>
    </section>

    <div className="home__lower">
      <TimesPanel />
      <ContinuePanel session={session} />
    </div>
  </div>
)

const TimesPanel = () => {
  const times = useTimes()
  const { sessions, current } = useSessions()
  const session = sessions.length > 1 ? sessions.find((s) => s.id === current)?.name : undefined
  if (times.length === 0) return <EmptyTimes />
  return (
    <section className="home__times" aria-labelledby="times-title">
      <header>
        <h2 id="times-title">
          Your times{session && <span className="home__session"> in {session}</span>}
        </h2>
        <a className="text-btn" href={pathTo('stats')}>
          All statistics
        </a>
      </header>
      <dl className="figures">
        <div>
          <dt>Personal best</dt>
          <dd>{formatTime(bestTime(times))}</dd>
        </div>
        <div>
          <dt>Average of 5</dt>
          <dd>{formatTime(averageOf(times, 5))}</dd>
        </div>
        <div>
          <dt>Average of 12</dt>
          <dd>{formatTime(averageOf(times, 12))}</dd>
        </div>
        <div>
          <dt>Solves</dt>
          <dd>{times.length}</dd>
        </div>
      </dl>
      {times.length > 1 && bestTime(times.slice(-RECENT_SOLVES)) !== undefined && <TrendChart times={times.slice(-RECENT_SOLVES)} height={170} />}
    </section>
  )
}

/** Whatever was left unfinished, plus the next lesson. */
const ContinuePanel = ({ session }: { session: CubeSession }) => {
  useScheme()
  const finished = useFinishedLessons()
  const lesson = LESSONS.find(({ id }) => !finished.has(id))
  const movesLeft = session.solution ? session.totalMoves - session.step : 0

  return (
    <nav className="home__continue" aria-label="Pick up where you left off">
      {movesLeft > 0 && (
        <a href={pathTo('solve')}>
          <span className="home__count num">{movesLeft}</span>
          <span>
            <strong>Finish your solve</strong>
            <span>
              {movesLeft === 1 ? 'One move' : `${movesLeft} moves`} to go
            </span>
          </span>
          <Icon name="next" />
        </a>
      )}
      {lesson && (
        <a href={pathTo('learn', lesson.id)}>
          <LessonGlyph lesson={lesson} />
          <span>
            <strong>{inSchemeWords(lesson.title)}</strong>
            <span>
              Lesson {LESSONS.indexOf(lesson) + 1} of {LESSONS.length}
            </span>
          </span>
          <Icon name="next" />
        </a>
      )}
      <a href={pathTo('timer')}>
        <span className="home__icon">
          <Icon name="timer" size={26} />
        </span>
        <span>
          <strong>Time a solve</strong>
          <span>With a fresh scramble</span>
        </span>
        <Icon name="next" />
      </a>
    </nav>
  )
}
