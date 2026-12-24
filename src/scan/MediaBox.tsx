import { useEffect, useRef, useState, type ReactNode } from 'react'
import { fitMedia, type Size } from './fitMedia'

type MediaBoxProps = {
  media: Size
  /** 'fill' crops the edges like a camera app but never the guide square; 'contain' shows everything. */
  mode: 'fill' | 'contain'
  children: ReactNode
}

/** Centres a photo or video in the space available. Children are placed relative to the picture itself. */
export const MediaBox = ({ media, mode, children }: MediaBoxProps) => {
  const stage = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })

  useEffect(() => {
    if (!stage.current) return
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    observer.observe(stage.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={stage} className="media-stage">
      <div className="media-box" style={fitMedia(media, size, mode)}>
        {children}
      </div>
    </div>
  )
}
