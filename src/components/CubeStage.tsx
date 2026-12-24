import { Suspense, lazy } from 'react'
import { colorsFromFacelets } from '../cube/state'
import { TileLoader } from '../ui/TileLoader'
import type { Cube3DProps } from './Cube3D'
import { CubeNet } from './CubeNet'
import { FallbackBoundary } from './FallbackBoundary'

const Cube3D = lazy(() => import('./Cube3D').then((module) => ({ default: module.Cube3D })))

type CubeStageProps = Cube3DProps & {
  /** Called when 3D is not possible here, e.g. no WebGL. The unfolded net is shown instead. */
  onUnavailable?: () => void
}

/** The 3D cube with a loading state, and the 2D net as a fallback. */
export const CubeStage = ({ onUnavailable, ...cube }: CubeStageProps) => (
  <FallbackBoundary
    fallback={<CubeNet colors={colorsFromFacelets(cube.facelets)} highlightFace={cube.nextMove?.face} />}
    onError={onUnavailable}
  >
    <Suspense
      fallback={
        <div className="cube-3d cube-3d--loading">
          <TileLoader />
          <span className="visually-hidden">Loading the 3D cube</span>
        </div>
      }
    >
      <Cube3D {...cube} />
    </Suspense>
  </FallbackBoundary>
)
