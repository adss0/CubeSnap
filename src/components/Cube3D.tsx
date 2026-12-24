import { useEffect, useRef } from 'react'
import type { Move } from '../cube/moves'
import { useScheme } from '../cube/scheme'
import { CubeScene, type CameraView, type SceneOptions } from './cubeScene'

export type CubeAnimation = { id: number; move: Move }

export type Cube3DProps = {
  facelets: string
  mask?: string
  nextMove?: Move
  animation?: CubeAnimation
  durationMs: number
  onAnimationEnd: () => void
  view?: CameraView
  /** Increase it to swing the camera back to `view`. */
  resetViewSignal?: number
  floating?: boolean
  interaction?: SceneOptions['interaction']
  label?: string
}

export const Cube3D = ({
  facelets,
  mask,
  nextMove,
  animation,
  durationMs,
  onAnimationEnd,
  view = 'front',
  resetViewSignal = 0,
  floating = false,
  interaction = 'full',
  label = '3D cube. Drag to look around.',
}: Cube3DProps) => {
  const host = useRef<HTMLDivElement>(null)
  const scene = useRef<CubeScene>(undefined)
  const initialView = useRef(view)
  const shownView = useRef({ view, resetViewSignal })
  const scheme = useScheme()

  useEffect(() => {
    if (!host.current) return
    const created = new CubeScene(host.current, { floating, interaction })
    created.lookFrom(initialView.current, true)
    scene.current = created
    return () => {
      created.dispose()
      scene.current = undefined
    }
  }, [floating, interaction])

  useEffect(() => {
    scene.current?.show({
      facelets,
      mask,
      nextMove,
      animation: animation && { ...animation, durationMs },
      onAnimationEnd,
    })
  }, [facelets, mask, nextMove, animation, durationMs, onAnimationEnd, scheme])

  useEffect(() => {
    const shown = shownView.current
    if (shown.view === view && shown.resetViewSignal === resetViewSignal) return
    shownView.current = { view, resetViewSignal }
    scene.current?.lookFrom(view)
  }, [view, resetViewSignal])

  return <div ref={host} className="cube-3d" role="img" aria-label={label} />
}
