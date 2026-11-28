import { useEffect, useRef, useState, type RefObject } from 'react'
import type { Color } from '../cube/colors'
import { defaultSquare, guessColor, sampleFace } from './colorDetection'

const INTERVAL_MS = 200
const SAMPLE_SIDE = 240

/** Readings that must match in a row (about 0.8 s) before the face counts as steady. */
export const STEADY_READINGS = 4

/** Returns true exactly once when the same reading has come in STEADY_READINGS times in a row. */
export const steadyTracker = () => {
  let previous = ''
  let repeats = 0
  return (reading: readonly Color[]): boolean => {
    const key = reading.join()
    repeats = key === previous ? repeats + 1 : 1
    previous = key
    return repeats === STEADY_READINGS
  }
}

/**
 * Reads the 9 stickers inside the guide square from the live video a few times
 * a second, and calls `onSteady` when the same colours have been read several
 * times in a row.
 */
export const useLiveReadout = (
  videoRef: RefObject<HTMLVideoElement | null>,
  active: boolean,
  onSteady: (guesses: Color[]) => void,
) => {
  const [guesses, setGuesses] = useState<Color[]>()
  const latestOnSteady = useRef(onSteady)

  useEffect(() => {
    latestOnSteady.current = onSteady
  })

  useEffect(() => {
    if (!active) return
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d', { willReadFrequently: true })
    const isSteady = steadyTracker()
    const timer = window.setInterval(() => {
      const video = videoRef.current
      if (!context || !video || video.videoWidth === 0 || video.paused) return
      const scale = SAMPLE_SIDE / Math.max(video.videoWidth, video.videoHeight)
      canvas.width = Math.round(video.videoWidth * scale)
      canvas.height = Math.round(video.videoHeight * scale)
      context.drawImage(video, 0, 0, canvas.width, canvas.height)
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
      const reading = sampleFace(pixels, defaultSquare(canvas.width, canvas.height)).map(guessColor)
      setGuesses(reading)
      if (isSteady(reading)) latestOnSteady.current(reading)
    }, INTERVAL_MS)
    return () => window.clearInterval(timer)
  }, [active, videoRef])

  return active ? guesses : undefined
}
