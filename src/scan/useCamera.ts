import { useEffect, useRef, useState } from 'react'

export type CameraState = 'starting' | 'live' | 'unavailable'

const describeCameraError = (error: unknown): string => {
  const name = error instanceof DOMException ? error.name : ''
  if (name === 'NotAllowedError') return 'Camera access was blocked. Allow it in the browser, or upload photos instead.'
  if (name === 'NotFoundError') return 'No camera was found. You can upload photos instead.'
  if (!window.isSecureContext) return 'The camera only works over HTTPS or on localhost. You can upload photos instead.'
  return 'The camera could not start. You can upload photos instead.'
}

/** Streams the rear camera (or any camera) into a video element while `enabled` is true. */
export const useCamera = (enabled: boolean) => {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<CameraState>('starting')
  const [error, setError] = useState<string>()

  const supported = typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia !== undefined

  useEffect(() => {
    if (!enabled || !supported) return
    let stream: MediaStream | undefined
    let cancelled = false
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } }, audio: false })
      .then((media) => {
        if (cancelled) {
          media.getTracks().forEach((track) => track.stop())
          return
        }
        stream = media
        const video = videoRef.current
        if (video) {
          video.srcObject = media
          void video.play()
        }
        setState('live')
      })
      .catch((cause: unknown) => {
        if (cancelled) return
        setState('unavailable')
        setError(describeCameraError(cause))
      })
    return () => {
      cancelled = true
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [enabled, supported])

  if (!supported) return { videoRef, state: 'unavailable' as CameraState, error: describeCameraError(undefined) }
  return { videoRef, state, error }
}
