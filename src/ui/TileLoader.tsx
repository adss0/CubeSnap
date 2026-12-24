import type { CSSProperties } from 'react'

export const TileLoader = ({ small = false }: { small?: boolean }) => (
  <span className={small ? 'tiles tiles--small' : 'tiles'} aria-hidden="true">
    {Array.from({ length: 9 }, (_, i) => (
      <i key={i} style={{ '--i': i } as CSSProperties} />
    ))}
  </span>
)
