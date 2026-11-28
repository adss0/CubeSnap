import { FACE_COLOR, type Face } from '../cube/colors'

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
export const SCAN_STEPS: readonly ScanStep[] = [
  { face: 'F', instruction: `${capitalise(FACE_COLOR.F)} centre facing you, ${FACE_COLOR.U} on top.` },
  { face: 'R', instruction: `Turn the whole cube left so ${FACE_COLOR.R} faces you. Keep ${FACE_COLOR.U} on top.` },
  { face: 'B', instruction: `Turn it left again so ${FACE_COLOR.B} faces you. Keep ${FACE_COLOR.U} on top.` },
  { face: 'L', instruction: `Turn it left again so ${FACE_COLOR.L} faces you. Keep ${FACE_COLOR.U} on top.` },
  {
    face: 'U',
    instruction: `Go back to ${FACE_COLOR.F} facing you, then tip the top towards you so ${FACE_COLOR.U} faces you and ${FACE_COLOR.B} is at the top.`,
  },
  {
    face: 'D',
    instruction: `Go back to ${FACE_COLOR.F} facing you, then tip the bottom towards you so ${FACE_COLOR.D} faces you and ${FACE_COLOR.F} is at the top.`,
  },
]
