import { FACES, FACE_COLOR, type Color, type Face } from '../cube/colors'
import { faceColorName } from '../cube/scheme'

/** One line of advice from what the camera reads right now. */
export const liveHint = (guesses: readonly Color[] | undefined, expected: Face, captured: ReadonlySet<Face>): string => {
  if (!guesses) return 'Starting to read colours'
  const seen = FACES.find((face) => FACE_COLOR[face] === guesses[4])
  if (seen === expected) return 'Hold steady'
  if (seen && captured.has(seen)) return `${faceColorName(seen)} is done. Turn to ${faceColorName(expected)}.`
  return `Looking for the ${faceColorName(expected)} centre`
}
