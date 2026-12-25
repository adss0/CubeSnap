import { pathTo } from '../shell/router'

const TABS = [
  { page: 'learn', label: 'Lessons' },
  { page: 'trainer', label: 'Algorithms' },
] as const

export const LearnTabs = ({ current }: { current: (typeof TABS)[number]['page'] }) => (
  <nav className="tabs" aria-label="Learn">
    {TABS.map(({ page, label }) => (
      <a key={page} href={pathTo(page)} aria-current={page === current ? 'page' : undefined}>
        {label}
      </a>
    ))}
  </nav>
)
