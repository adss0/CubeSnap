import { inSchemeWords, useScheme } from '../cube/scheme'
import { LearnTabs } from '../learn/LearnTabs'
import { formatTime } from '../practice/stats'
import { pathTo } from '../shell/router'
import { practiseParam } from './address'
import { CaseGlyph } from './CaseGlyph'
import { CASES, GROUPS } from './cases'
import { caseStats, setChosen, useTrainerRecord } from './record'

export const TrainerPage = () => {
  useScheme()
  const { chosen, times } = useTrainerRecord()
  const practised = CASES.filter((c) => times.some((t) => t.case === c.id)).length

  return (
    <div className="page learn trainer">
      <header className="learn__intro">
        <LearnTabs current="trainer" />
        <h1>A faster last layer</h1>
        <p>
          {inSchemeWords(
            `${CASES.length} algorithms replace the last four stages of beginner mode. You need at most one from each group. For these, hold yellow on top and green facing you.`,
          )}
        </p>
        <p className="trainer__count num">
          {practised} of {CASES.length} practised
        </p>
        {chosen.length > 0 ? (
          <a className="btn btn--primary btn--large" href={pathTo('trainer', practiseParam())}>
            {chosen.length === CASES.length ? 'Practise all' : `Practise ${chosen.length} chosen`}
          </a>
        ) : (
          <button type="button" className="btn btn--large" onClick={() => setChosen(CASES.map((c) => c.id), true)}>
            Choose all cases
          </button>
        )}
      </header>

      <div>
        {GROUPS.map((group) => {
          const ids = group.cases.map((c) => c.id)
          const all = ids.every((id) => chosen.includes(id))
          return (
            <section key={group.id} className="case-group" aria-labelledby={`group-${group.id}`}>
              <header>
                <div>
                  <h2 id={`group-${group.id}`}>{inSchemeWords(group.title)}</h2>
                  <p>{inSchemeWords(group.goal)}</p>
                </div>
                <button type="button" className="text-btn" onClick={() => setChosen(ids, !all)}>
                  {all ? 'Clear' : 'Choose all'}
                </button>
              </header>
              <ul>
                {group.cases.map((algCase) => {
                  const { recent } = caseStats(times, algCase.id)
                  return (
                    <li key={algCase.id}>
                      <a href={pathTo('trainer', algCase.id)}>
                        <CaseGlyph algCase={algCase} />
                        <span>
                          <strong>{algCase.name}</strong>
                          <span className="case-group__moves">{algCase.moves}</span>
                        </span>
                        {recent !== undefined && <span className="num">{formatTime(recent)}</span>}
                      </a>
                      <label className="tick">
                        <input
                          type="checkbox"
                          checked={chosen.includes(algCase.id)}
                          onChange={(event) => setChosen([algCase.id], event.target.checked)}
                          aria-label={`Include ${algCase.name} in practice`}
                        />
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
