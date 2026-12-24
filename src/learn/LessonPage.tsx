import { useState } from 'react'
import { inSchemeWords, useScheme } from '../cube/scheme'
import { navigate, pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import { DemoPlayer } from './DemoPlayer'
import { LESSONS, type Lesson } from './lessons'
import { finishLesson } from './progress'

export const LessonPage = ({ lesson }: { lesson: Lesson }) => {
  useScheme()
  const [index, setIndex] = useState(0)
  const step = lesson.steps[index]
  const isLast = index === lesson.steps.length - 1
  const nextLesson = LESSONS[LESSONS.indexOf(lesson) + 1]

  const goNext = () => {
    if (!isLast) {
      setIndex(index + 1)
      return
    }
    finishLesson(lesson.id)
    if (nextLesson) navigate('learn', nextLesson.id)
    else navigate('learn')
  }

  return (
    <div className="page page--fixed lesson">
      <DemoPlayer key={`${lesson.id}-${index}`} demo={step.demo} />

      <aside className="lesson__panel">
        <header>
          <a className="icon-btn" href={pathTo('learn')} aria-label="All lessons">
            <Icon name="previous" />
          </a>
          <p>{inSchemeWords(lesson.title)}</p>
        </header>
        <div key={`${lesson.id}-${index}`} className="lesson__text">
          <h1>{inSchemeWords(step.title)}</h1>
          <p>{inSchemeWords(step.text)}</p>
        </div>
        <footer>
          {lesson.steps.length > 1 && (
            <ol className="lesson__steps" aria-label="Steps">
              {lesson.steps.map((s, i) => (
                <li key={s.title}>
                  <button
                    type="button"
                    aria-label={`Step ${i + 1}: ${inSchemeWords(s.title)}`}
                    aria-current={i === index ? 'step' : undefined}
                    data-state={i < index ? 'done' : i === index ? 'current' : 'ahead'}
                    onClick={() => setIndex(i)}
                  />
                </li>
              ))}
            </ol>
          )}
          <div className="lesson__nav">
            <button type="button" className="btn btn--large" onClick={() => setIndex(index - 1)} disabled={index === 0}>
              Previous
            </button>
            <button type="button" className="btn btn--primary btn--large" onClick={goNext}>
              {!isLast ? 'Next' : nextLesson ? 'Next lesson' : 'Finish'}
            </button>
          </div>
        </footer>
      </aside>
    </div>
  )
}
