import { useMemo } from 'react'
import { inSchemeWords, useScheme } from '../cube/scheme'
import { DemoPlayer } from '../learn/DemoPlayer'
import { formatTime } from '../practice/stats'
import { pathTo } from '../shell/router'
import { Icon } from '../ui/Icon'
import { practiseParam } from './address'
import { CASES, groupOf, type AlgCase } from './cases'
import { caseStats, useTrainerRecord } from './record'
import { caseDemo } from './setup'

export const CasePage = ({ algCase }: { algCase: AlgCase }) => {
  useScheme()
  const { times } = useTrainerRecord()
  const { count, best, recent } = caseStats(times, algCase.id)
  const demo = useMemo(() => caseDemo(algCase), [algCase])
  const next = CASES[(CASES.indexOf(algCase) + 1) % CASES.length]

  return (
    <div className="page page--fixed lesson">
      <DemoPlayer demo={demo} />

      <aside className="lesson__panel">
        <header>
          <a className="icon-btn" href={pathTo('trainer')} aria-label="All algorithms">
            <Icon name="previous" />
          </a>
          <p>{inSchemeWords(groupOf(algCase).title)}</p>
        </header>
        <div className="lesson__text">
          <h1>{algCase.name}</h1>
          <p>{inSchemeWords(algCase.look)}</p>
          {count > 0 && (
            <dl className="figures case-figures">
              <div>
                <dt>Best</dt>
                <dd>{formatTime(best)}</dd>
              </div>
              <div>
                <dt>Last five</dt>
                <dd>{formatTime(recent)}</dd>
              </div>
              <div>
                <dt>Tries</dt>
                <dd>{count}</dd>
              </div>
            </dl>
          )}
        </div>
        <footer>
          <div className="lesson__nav">
            <a className="btn btn--large" href={pathTo('trainer', next.id)}>
              Next case
            </a>
            <a className="btn btn--primary btn--large" href={pathTo('trainer', practiseParam(algCase.id))}>
              Practise
            </a>
          </div>
        </footer>
      </aside>
    </div>
  )
}
