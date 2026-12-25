import { useEffect, useRef, type ReactNode } from 'react'
import { BrandMark, Icon, type IconName } from '../ui/Icon'
import { Toasts } from '../ui/Toasts'
import { useQuiet } from './quiet'
import { pathTo, type Page, type Route } from './router'

const LINKS: readonly { page: Page; label: string; icon: IconName }[] = [
  { page: 'home', label: 'Home', icon: 'home' },
  { page: 'solve', label: 'Solve', icon: 'solve' },
  { page: 'learn', label: 'Learn', icon: 'learn' },
  { page: 'timer', label: 'Timer', icon: 'timer' },
  { page: 'stats', label: 'Stats', icon: 'stats' },
  { page: 'settings', label: 'Settings', icon: 'settings' },
]

const TITLE: Record<Page, string> = {
  home: 'CubeSnap',
  solve: 'Solve · CubeSnap',
  scan: 'Scan · CubeSnap',
  learn: 'Learn · CubeSnap',
  trainer: 'Algorithms · CubeSnap',
  timer: 'Timer · CubeSnap',
  stats: 'Stats · CubeSnap',
  settings: 'Settings · CubeSnap',
}

/** Pages without a link of their own light up the one they belong to. */
const PARENT: Partial<Record<Page, Page>> = { scan: 'solve', trainer: 'learn' }

type ShellProps = { route: Route; children: ReactNode }

export const Shell = ({ route, children }: ShellProps) => {
  const main = useRef<HTMLElement>(null)
  const quiet = useQuiet()
  const key = `${route.page}/${route.param ?? ''}`
  const shownKey = useRef(key)
  const activePage: Page = PARENT[route.page] ?? route.page

  // A new page starts at the top, and screen readers and the Tab key start from its content.
  useEffect(() => {
    document.title = TITLE[route.page]
    if (shownKey.current === key) return
    shownKey.current = key
    window.scrollTo(0, 0)
    main.current?.focus({ preventScroll: true })
  }, [key, route.page])

  const className = ['shell', route.page === 'scan' ? 'shell--immersive' : '', quiet ? 'shell--quiet' : ''].join(' ')

  return (
    <div className={className}>
      <nav className="nav" aria-label="Main">
        <a className="nav__brand" href={pathTo('home')} aria-label="CubeSnap home">
          <BrandMark />
        </a>
        <ul className="nav__links">
          {LINKS.map(({ page, label, icon }) => (
            <li key={page}>
              <a className="nav__link" href={pathTo(page)} aria-current={activePage === page ? 'page' : undefined}>
                <Icon name={icon} size={22} />
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <main ref={main} tabIndex={-1}>
        {children}
      </main>
      <Toasts />
    </div>
  )
}
