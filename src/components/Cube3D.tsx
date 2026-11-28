import { useEffect, useRef } from 'react'
import type { Face } from '../cube/colors'
import type { Move } from '../cube/moves'
import { useScheme } from '../cube/scheme'
import { CubeScene } from './cubeScene'

export type CubeAnimation = { id: number; move: Move }

type Cube3DProps = {
  facelets: string
  animation?: CubeAnimation
  durationMs: number
  onAnimationEnd: () => void
  highlightFace?: Face
  resetViewSignal: number
}

export const Cube3D = ({ facelets, animation, durationMs, onAnimationEnd, highlightFace, resetViewSignal }: Cube3DProps) => {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<CubeScene>(undefined)
  const scheme = useScheme()

  useEffect(() => {
    if (!host.current) return
    const created = new CubeScene(host.current)
    scene.current = created
    return () => {
      created.dispose()
      scene.current = undefined
    }
  }, [])

  useEffect(() => {
    scene.current?.show(facelets, highlightFace, animation && { ...animation, durationMs }, onAnimationEnd)
  }, [facelets, highlightFace, animation, durationMs, onAnimationEnd, scheme])

  useEffect(() => {
    if (resetViewSignal > 0) scene.current?.resetView()
  }, [resetViewSignal])

  return <div ref={host} className="cube-3d" role="img" aria-label="3D cube preview. Drag to look around." />
}
