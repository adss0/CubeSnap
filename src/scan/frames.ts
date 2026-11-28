import type { Pixels } from './colorDetection'

/** A still image ready for sampling, plus a small JPEG for showing it. */
export type Frame = { pixels: Pixels; width: number; height: number; url: string }

const MAX_SIDE = 1024

const toFrame = (source: CanvasImageSource, width: number, height: number): Frame => {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width * scale)
  canvas.height = Math.round(height * scale)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('This browser cannot read images.')
  context.drawImage(source, 0, 0, canvas.width, canvas.height)
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
  return { pixels, width: canvas.width, height: canvas.height, url: canvas.toDataURL('image/jpeg', 0.8) }
}

export const frameFromVideo = (video: HTMLVideoElement): Frame => toFrame(video, video.videoWidth, video.videoHeight)

/** Decodes an uploaded photo. Browsers apply the photo's EXIF rotation by default. */
export const frameFromFile = async (file: File): Promise<Frame> => {
  const bitmap = await createImageBitmap(file)
  try {
    return toFrame(bitmap, bitmap.width, bitmap.height)
  } finally {
    bitmap.close()
  }
}
