import { useSyncExternalStore } from 'react'
import { COLORS, COLOR_HEX, FACE_COLOR, type Color, type Face } from './colors'

/** How one sticker colour is shown and named. */
export type ColorStyle = { name: string; hex: string }

/**
 * The cube's colour scheme. Internally each colour id stays tied to its face
 * (white is always the top face), so a custom scheme only changes how each
 * face's stickers are named and drawn: a cube with, say, pink instead of
 * orange just renames and recolours the left face.
 */
export type Scheme = Record<Color, ColorStyle>

export const STANDARD_SCHEME: Scheme = Object.fromEntries(
  COLORS.map((color) => [color, { name: color, hex: COLOR_HEX[color] }]),
) as Scheme

export const SCHEME_KEY = 'cubesnap:scheme:v1'
const HEX = /^#[0-9a-f]{6}$/i

/** Fills any gaps in a saved or imported scheme with the standard colours. */
export const parseScheme = (value: unknown): Scheme => {
  const data = value as Partial<Record<Color, Partial<ColorStyle>>> | null
  if (typeof data !== 'object' || data === null) return STANDARD_SCHEME
  return Object.fromEntries(
    COLORS.map((color) => {
      const style = data[color]
      const name = typeof style?.name === 'string' && style.name.trim() ? style.name.trim() : STANDARD_SCHEME[color].name
      const hex = typeof style?.hex === 'string' && HEX.test(style.hex) ? style.hex : STANDARD_SCHEME[color].hex
      return [color, { name, hex }]
    }),
  ) as Scheme
}

const load = (): Scheme => {
  try {
    return parseScheme(JSON.parse(localStorage.getItem(SCHEME_KEY) ?? 'null'))
  } catch {
    return STANDARD_SCHEME
  }
}

let current: Scheme = typeof localStorage === 'undefined' ? STANDARD_SCHEME : load()
const listeners = new Set<() => void>()

export const getScheme = (): Scheme => current

export const setScheme = (scheme: Scheme) => {
  current = scheme
  try {
    if (scheme === STANDARD_SCHEME) localStorage.removeItem(SCHEME_KEY)
    else localStorage.setItem(SCHEME_KEY, JSON.stringify(scheme))
  } catch {
    // Not saved, but still used for this visit.
  }
  listeners.forEach((listener) => listener())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Re-renders the component when the scheme changes. */
export const useScheme = (): Scheme => useSyncExternalStore(subscribe, getScheme, getScheme)

export const colorName = (color: Color): string => current[color].name
export const colorHex = (color: Color): string => current[color].hex
/** Name of the colour on a face's centre, e.g. faceColorName('U') → "white". */
export const faceColorName = (face: Face): string => colorName(FACE_COLOR[face])
export const isStandardScheme = (scheme: Scheme): boolean =>
  COLORS.every((c) => scheme[c].name === STANDARD_SCHEME[c].name && scheme[c].hex.toLowerCase() === STANDARD_SCHEME[c].hex.toLowerCase())

const LETTER: Record<Color, string> = { white: 'W', red: 'R', green: 'G', yellow: 'Y', orange: 'O', blue: 'B' }

/** Single-letter label so stickers can be told apart without relying on colour. */
export const colorLetter = (color: Color): string =>
  current[color].name === STANDARD_SCHEME[color].name ? LETTER[color] : current[color].name[0].toUpperCase()

const capitalise = (text: string) => text[0].toUpperCase() + text.slice(1)

/**
 * Rewrites text written for the standard scheme ("white cross", "yellow face")
 * with this scheme's names, for the stage descriptions.
 */
export const inSchemeWords = (text: string): string =>
  text.replace(/\b(white|yellow|red|green|blue|orange)\b/gi, (word) => {
    const name = colorName(word.toLowerCase() as Color)
    return word[0] === word[0].toUpperCase() ? capitalise(name) : name
  })
