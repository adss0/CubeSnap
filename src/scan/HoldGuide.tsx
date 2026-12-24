import { FACE_COLOR, type Face } from '../cube/colors'
import { colorHex, faceColorName } from '../cube/scheme'
import { IsoCube } from '../ui/IsoCube'

/** For the face being photographed, the faces that end up above it and to its right. */
const NEIGHBOURS: Record<Face, { up: Face; right: Face }> = {
  F: { up: 'U', right: 'R' },
  R: { up: 'U', right: 'B' },
  B: { up: 'U', right: 'L' },
  L: { up: 'U', right: 'F' },
  U: { up: 'B', right: 'R' },
  D: { up: 'F', right: 'R' },
}

const centreOnly = (face: Face) => Array.from({ length: 9 }, (_, i) => (i === 4 ? colorHex(FACE_COLOR[face]) : undefined))

/** How to hold the cube: the face to photograph is the one at the front left. */
export const HoldGuide = ({ face }: { face: Face }) => {
  const { up, right } = NEIGHBOURS[face]
  return (
    <IsoCube
      className="hold-guide"
      sides={{ up: centreOnly(up), front: centreOnly(face), right: centreOnly(right) }}
      label={`${faceColorName(face)} towards the camera, ${faceColorName(up)} above it`}
    />
  )
}
