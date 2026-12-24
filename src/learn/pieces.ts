import { FACES, STICKER_COUNT, centerIndex, type Face } from '../cube/colors'
import { CORNER_FACELETS, CORNER_FACES, EDGE_FACELETS, EDGE_FACES } from '../cube/facelets'

const hasFace = (faces: readonly Face[], face: Face) => faces.includes(face)

export const CENTRES = FACES.map(centerIndex)

export const EDGES = EDGE_FACELETS.flat()
export const CORNERS = CORNER_FACELETS.flat()

/** All stickers of the edges (or corners) that touch a face. */
export const edgesOn = (face: Face) => EDGE_FACELETS.filter((_, i) => hasFace(EDGE_FACES[i], face)).flat()
export const cornersOn = (face: Face) => CORNER_FACELETS.filter((_, i) => hasFace(CORNER_FACES[i], face)).flat()

export const MIDDLE_EDGES = EDGE_FACELETS.filter((_, i) => !EDGE_FACES[i].some((f) => f === 'U' || f === 'D')).flat()

/** Stickers of one piece, named by its faces in any order, e.g. "UF" or "URF". */
export const piece = (name: string): number[] => {
  const wanted = [...name].sort().join('')
  const matches = (faces: readonly Face[]) => [...faces].sort().join('') === wanted
  const edge = EDGE_FACES.findIndex(matches)
  if (edge !== -1) return [...EDGE_FACELETS[edge]]
  const corner = CORNER_FACES.findIndex(matches)
  if (corner !== -1) return [...CORNER_FACELETS[corner]]
  throw new Error(`Unknown piece "${name}"`)
}

/** Keeps only the stickers that sit on the given face when the cube is solved. */
export const stickersOf = (face: Face, stickers: readonly number[]) => {
  const start = FACES.indexOf(face) * 9
  return stickers.filter((i) => i >= start && i < start + 9)
}

/** A string with '1' for each listed sticker and '0' for the rest. */
export const maskOf = (stickers: readonly number[]): string => {
  const shown = new Set(stickers)
  return Array.from({ length: STICKER_COUNT }, (_, i) => (shown.has(i) ? '1' : '0')).join('')
}
