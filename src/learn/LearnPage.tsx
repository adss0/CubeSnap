import { inSchemeWords, useScheme } from '../cube/scheme'
import { pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import { LessonGlyph } from './LessonGlyph'
import { LESSONS } from './lessons'
import { LearnTabs } from './LearnTabs'
import { useFinishedLessons } from './progress'

export const LearnPage = () => {
  useScheme()
  const finished = useFinishedLessons()
  const next = LESSONS.find((lesson) => !finished.has(lesson.id))

  return (
    <div className="page learn">
      <header className="learn__intro">
        <LearnTabs current="learn" />
        <h1>Solve it yourself</h1>
        <p>
          Eight short lessons, one layer at a time. They use the same method and the same hold as beginner mode, so you can
          follow along on your own cube.
        </p>
        <div className="learn__progress">
          <span className="learn__tiles" aria-hidden="true">
            {LESSONS.map((lesson) => (
              <i key={lesson.id} data-done={finished.has(lesson.id) || undefined} />
            ))}
          </span>
          <span className="num">
            {finished.size} of {LESSONS.length} done
          </span>
        </div>
        <a className="btn btn--primary btn--large" href={pathTo('learn', (next ?? LESSONS[0]).id)}>
          {finished.size === 0 ? 'Start the first lesson' : next ? 'Continue' : 'Go through it again'}
        </a>
      </header>

      <ol className="lesson-list">
        {LESSONS.map((lesson) => (
          <li key={lesson.id}>
            <a href={pathTo('learn', lesson.id)} data-next={lesson === next || undefined}>
              <LessonGlyph lesson={lesson} />
              <span>
                <strong>{inSchemeWords(lesson.title)}</strong>
                <span>{inSchemeWords(lesson.summary)}</span>
              </span>
              {finished.has(lesson.id) ? (
                <span className="lesson-list__done">
                  <Icon name="check" />
                  <span className="visually-hidden">Done</span>
                </span>
              ) : (
                <Icon name="next" />
              )}
            </a>
          </li>
        ))}
      </ol>
    </div>
  )
}
