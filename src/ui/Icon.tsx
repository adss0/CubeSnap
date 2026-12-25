/** Icons share one grid (20px), one stroke and square-ish joins, so they read as a set. */
const PATHS = {
  home: 'M3.5 9 10 3.5 16.5 9v7.5h-4.75v-4.75h-3.5v4.75H3.5z',
  solve: 'M10 2.75 16.5 6.4v7.2L10 17.25 3.5 13.6V6.4zM3.5 6.4 10 10l6.5-3.6M10 10v7.25',
  learn: 'M10 5.5C8.3 4.3 6 3.9 3 4v11.5c3-.1 5.3.3 7 1.5 1.7-1.2 4-1.6 7-1.5V4c-3-.1-5.3.3-7 1.5zm0 0V17',
  timer: 'M10 17a6.25 6.25 0 1 0 0-12.5A6.25 6.25 0 0 0 10 17zm0-9.5v3.25l2 1.5M8 2.5h4',
  stats: 'M3.5 16.5v-5M7.8 16.5v-9M12.2 16.5v-6.5M16.5 16.5v-13',
  settings: 'M3 6h7.5M14.5 6H17M3 14h2.5M9.5 14H17M12.5 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7.5 16a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  scan: 'M3 7V3h4M13 3h4v4M17 13v4h-4M7 17H3v-4M7.5 7.5h5v5h-5z',
  play: 'M6.5 4.2v11.6l9-5.8z',
  pause: 'M7 4.5v11M13 4.5v11',
  next: 'M7.5 4.5 13 10l-5.5 5.5',
  down: 'M4.5 7.5 10 13l5.5-5.5',
  plus: 'M10 4v12M4 10h12',
  previous: 'M12.5 4.5 7 10l5.5 5.5',
  start: 'M5 4.5v11M15 4.5 9.5 10l5.5 5.5',
  close: 'M5 5l10 10M15 5 5 15',
  check: 'M4 10.5 8 14.5 16 5.5',
  retry: 'M4 4v4h4M4.4 8A6.25 6.25 0 1 1 3.75 11',
  upload: 'M10 13V3.5M6 7.25 10 3.5l4 3.75M3.5 12.5v4h13v-4',
  download: 'M10 3.5V13M6 9.25 10 13l4-3.75M3.5 12.5v4h13v-4',
  shuffle: 'M3 6h3l7 8h4M3 14h3l2.2-2.5M10.8 8.5 13 6h4M15 3.5 17.5 6 15 8.5M15 11.5l2.5 2.5-2.5 2.5',
  below: 'M3.5 6.5 10 3l6.5 3.5L10 10zM10 17.25v-4.5M7.5 14.75 10 12.25l2.5 2.5',
  view: 'M3.5 10a6.5 6.5 0 1 0 2-4.7M3.5 3.5v3.75h3.75M10 7.5 12.5 9v2.5L10 13l-2.5-1.5V9z',
  net: 'M8 3h4v4H8zM3 8h4v4H3zM8 8h4v4H8zM13 8h4v4h-4zM8 13h4v4H8z',
  trash: 'M3.5 5.5h13M8 5.5V3.5h4v2M5.25 5.5l.75 11h8l.75-11',
  copy: 'M7 7h9.5v9.5H7zM13 7V3.5H3.5V13H7',
} as const

export type IconName = keyof typeof PATHS

export const Icon = ({ name, size = 20 }: { name: IconName; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 20 20"
    fill={name === 'play' ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d={PATHS[name]} />
  </svg>
)

/** Eight quiet tiles and the last one snapping into place. */
export const BrandMark = ({ size = 30 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    {Array.from({ length: 9 }, (_, i) => {
      const last = i === 2
      return (
        <rect
          key={i}
          x={2 + (i % 3) * 9 + (last ? 2 : 0)}
          y={6 + Math.floor(i / 3) * 9 - (last ? 2 : 0)}
          width="8"
          height="8"
          rx="1.8"
          fill={last ? 'var(--accent)' : 'var(--text)'}
        />
      )
    })}
  </svg>
)
