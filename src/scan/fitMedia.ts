import { defaultSquare } from './colorDetection'

export type Size = { width: number; height: number }

/** The guide square may take up at most this share of the shorter side of the stage. */
const MAX_GUIDE_SHARE = 0.84

/** Size, in CSS pixels, at which to draw a picture inside a stage. */
export const fitMedia = (media: Size, stage: Size, mode: 'fill' | 'contain'): Size => {
  const ratios = [stage.width / media.width, stage.height / media.height]
  const contain = Math.min(...ratios)
  const cover = Math.max(...ratios)
  const guide = defaultSquare(media.width, media.height).size
  const guideFits = (Math.min(stage.width, stage.height) * MAX_GUIDE_SHARE) / guide
  const scale = mode === 'contain' ? contain : Math.min(cover, Math.max(contain, guideFits))
  return { width: media.width * scale, height: media.height * scale }
}
