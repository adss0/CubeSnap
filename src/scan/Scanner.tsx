import { useRef, useState, type ChangeEvent } from 'react'
import { FACES, FACE_COLOR, type Color, type Face } from '../cube/colors'
import { colorHex, faceColorName, useScheme } from '../cube/scheme'
import { Icon } from '../ui/Icon'
import { classifyStickers, defaultSquare, guessColor, sampleFace, type Detection, type Rgb } from './colorDetection'
import { FaceProgress } from './FaceProgress'
import { FrameAdjuster } from './FrameAdjuster'
import { frameFromFile, frameFromVideo, type Frame } from './frames'
import { GuideGrid } from './GuideGrid'
import { HoldGuide } from './HoldGuide'
import { liveHint } from './liveHint'
import { MediaBox } from './MediaBox'
import { scanSteps } from './scanOrder'
import { useCamera } from './useCamera'
import { useLiveReadout } from './useLiveReadout'

type Capture = { samples: Rgb[]; reading: Color[]; frame: Frame }

type ScannerProps = {
  onComplete: (detection: Detection) => void
  onCancel: () => void
}

export const Scanner = ({ onComplete, onCancel }: ScannerProps) => {
  useScheme()
  const [stepIndex, setStepIndex] = useState(0)
  const [captures, setCaptures] = useState<Partial<Record<Face, Capture>>>({})
  const [frame, setFrame] = useState<Frame>()
  const [uploadError, setUploadError] = useState<string>()
  const [videoSize, setVideoSize] = useState({ width: 1280, height: 1280 })
  const [autoCapture, setAutoCapture] = useState(true)
  /** The latest capture, replayed as a short flash over the viewfinder. */
  const [flash, setFlash] = useState<{ id: number; reading: Color[] }>()
  const fileInput = useRef<HTMLInputElement>(null)
  const camera = useCamera(true)
  const steps = scanSteps()
  const step = steps[stepIndex]
  const captured = captures[step.face]
  const capturedFaces = new Set(FACES.filter((face) => captures[face]))
  const allCaptured = capturedFaces.size === FACES.length
  const live = camera.state === 'live'

  const saveCapture = (samples: Rgb[], still: Frame) => {
    const reading = samples.map(guessColor)
    const next = { ...captures, [step.face]: { samples, reading, frame: still } }
    setCaptures(next)
    setFrame(undefined)
    setFlash((last) => ({ id: (last?.id ?? 0) + 1, reading }))
    navigator.vibrate?.(15)
    const later = steps.findIndex((s, i) => i > stepIndex && !next[s.face])
    const firstMissing = steps.findIndex((s) => !next[s.face])
    setStepIndex(later !== -1 ? later : firstMissing !== -1 ? firstMissing : stepIndex)
  }

  const takePhoto = () => {
    const video = camera.videoRef.current
    if (!video || video.videoWidth === 0) return
    setFrame(frameFromVideo(video))
  }

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploadError(undefined)
    try {
      setFrame(await frameFromFile(file))
    } catch {
      setUploadError('That file could not be opened as a picture.')
    }
  }

  const retake = () => {
    setFlash(undefined)
    setCaptures((current) => ({ ...current, [step.face]: undefined }))
  }

  /** Auto-capture: the face has read steadily and its centre is the colour this step expects. */
  const captureIfExpected = (guesses: Color[]) => {
    const video = camera.videoRef.current
    if (!autoCapture || frame || captured || guesses[4] !== FACE_COLOR[step.face] || !video) return
    const still = frameFromVideo(video)
    saveCapture(sampleFace(still.pixels, defaultSquare(still.width, still.height)), still)
  }

  const guesses = useLiveReadout(camera.videoRef, live && !frame && !captured, captureIfExpected)
  const matched = guesses?.[4] === FACE_COLOR[step.face]

  const finish = () => {
    onComplete(classifyStickers(FACES.flatMap((face) => captures[face]?.samples ?? [])))
  }

  const openFilePicker = () => fileInput.current?.click()

  return (
    <section className="scan" aria-label="Scan your cube">
      <input ref={fileInput} type="file" accept="image/*" hidden onChange={(event) => void upload(event)} />

      <header className="scan__bar">
        <button type="button" className="icon-btn" aria-label="Close the scanner" onClick={onCancel}>
          <Icon name="close" />
        </button>
        <p className="num">
          {capturedFaces.size} of 6 faces
        </p>
        <button type="button" className="icon-btn" aria-label="Upload a photo instead" onClick={openFilePicker}>
          <Icon name="upload" />
        </button>
      </header>

      {/* The video stays mounted so the camera keeps running while a photo is lined up. */}
      <div className="scan__view" hidden={frame !== undefined}>
        {camera.state === 'unavailable' ? (
          <div className="scan__no-camera">
            <p>{camera.error}</p>
            <button type="button" className="btn btn--large" onClick={openFilePicker}>
              <Icon name="upload" />
              Upload the {faceColorName(step.face)} face
            </button>
          </div>
        ) : (
          <MediaBox media={videoSize} mode="fill">
            <video
              ref={camera.videoRef}
              playsInline
              muted
              aria-label="Camera preview"
              data-live={live || undefined}
              onLoadedMetadata={(event) =>
                setVideoSize({ width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })
              }
            />
            <GuideGrid
              square={defaultSquare(videoSize.width, videoSize.height)}
              media={videoSize}
              guesses={captured ? captured.reading : guesses}
              matched={matched || captured !== undefined}
            />
          </MediaBox>
        )}
        {flash && (
          <div key={flash.id} className="scan__flash" aria-hidden="true">
            {flash.reading.map((color, i) => (
              <i key={i} style={{ background: colorHex(color) }} />
            ))}
          </div>
        )}
        {live && (
          <p className="scan__hint" role="status">
            {captured ? `${faceColorName(step.face)} face captured` : liveHint(guesses, step.face, capturedFaces)}
          </p>
        )}
      </div>

      {frame ? (
        <FrameAdjuster
          key={frame.url}
          frame={frame}
          face={step.face}
          initialSquare={defaultSquare(frame.width, frame.height)}
          onConfirm={(samples) => saveCapture(samples, frame)}
          onRetake={() => setFrame(undefined)}
        />
      ) : (
        <div className="scan__panel">
          <div key={step.face} className="scan__instruction">
            <HoldGuide face={step.face} />
            <div>
              <h1>{allCaptured ? 'All six faces captured' : `Show the ${faceColorName(step.face)} face`}</h1>
              <p>{allCaptured ? 'Check the colours next, or tap a face to retake it.' : step.instruction}</p>
            </div>
          </div>
          <FaceProgress
            steps={steps}
            current={step.face}
            readings={Object.fromEntries(FACES.map((face) => [face, captures[face]?.reading]))}
            onSelect={(face) => setStepIndex(steps.findIndex((s) => s.face === face))}
          />
          {uploadError && (
            <p className="notice" role="alert">
              {uploadError}
            </p>
          )}
          <div className="scan__actions">
            {captured ? (
              <button type="button" className="btn btn--large" onClick={retake}>
                Retake {faceColorName(step.face)}
              </button>
            ) : (
              live && (
                <button type="button" className="btn btn--large" onClick={takePhoto}>
                  Take photo
                </button>
              )
            )}
            {allCaptured && (
              <button type="button" className="btn btn--primary btn--large" onClick={finish}>
                Check colours
              </button>
            )}
          </div>
          {live && (
            <label className="switch">
              <input type="checkbox" role="switch" checked={autoCapture} onChange={(event) => setAutoCapture(event.target.checked)} />
              Capture by itself when steady
            </label>
          )}
          <p className="scan__tip">Even light works best. Tilt the cube a little if a sticker shows glare.</p>
        </div>
      )}
    </section>
  )
}
