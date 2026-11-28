import type { Face } from '../cube/colors'
import { faceColorName } from '../cube/scheme'

const capitalise = (text: string) => text[0].toUpperCase() + text.slice(1)

export type ScanStep = {
  face: Face
  /** What the user should do with the cube before taking this photo. */
  instruction: string
}

/**
 * Every photo has to be taken with the face turned the way the net expects:
 * the four sides with white on top, the top with the back edge up, and the
 * bottom with the front edge up.
 */
export const scanSteps = (): ScanStep[] => {
  const [up, front, right, back, left, down] = (['U', 'F', 'R', 'B', 'L', 'D'] as const).map(faceColorName)
  return [
    { face: 'F', instruction: `${capitalise(front)} centre facing you, ${up} on top.` },
    { face: 'R', instruction: `Turn the whole cube left so ${right} faces you. Keep ${up} on top.` },
    { face: 'B', instruction: `Turn it left again so ${back} faces you. Keep ${up} on top.` },
    { face: 'L', instruction: `Turn it left again so ${left} faces you. Keep ${up} on top.` },
    {
      face: 'U',
      instruction: `Go back to ${front} facing you, then tip the top towards you so ${up} faces you and ${back} is at the top.`,
    },
    {
      face: 'D',
      instruction: `Go back to ${front} facing you, then tip the bottom towards you so ${down} faces you and ${front} is at the top.`,
    },
  ]
}
