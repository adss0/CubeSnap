import { PRACTISE } from './address'
import { CASES, findCase } from './cases'
import { CasePage } from './CasePage'
import { DrillPage } from './DrillPage'
import { useTrainerRecord } from './record'
import { TrainerPage } from './TrainerPage'

/** `trainer` is the list, `trainer/sune` one case, `trainer/practise` the mix and `trainer/practise-sune` one case timed. */
export const TrainerRoute = ({ param }: { param?: string }) => {
  const { chosen } = useTrainerRecord()
  if (param === PRACTISE && chosen.length > 0) {
    return <DrillPage key="mix" cases={CASES.filter((c) => chosen.includes(c.id))} />
  }
  const single = param?.startsWith(`${PRACTISE}-`) ? findCase(param.slice(PRACTISE.length + 1)) : undefined
  if (single) return <DrillPage key={single.id} cases={[single]} />
  const shown = findCase(param)
  return shown ? <CasePage key={shown.id} algCase={shown} /> : <TrainerPage />
}
