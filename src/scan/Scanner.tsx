import { useRef, useState, type ChangeEvent } from 'react'
import { FACES, FACE_COLOR, FACE_NAME, type Color, type Face } from '../cube/colors'
import { colorHex, faceColorName } from '../cube/scheme'
import { classifyStickers, defaultSquare, sampleFace, type Detection, type Rgb } from './colorDetection'
import { FrameAdjuster } from './FrameAdjuster'
import { frameFromFile, frameFromVideo, type Frame } from './frames'
import { scanSteps } from './scanOrder'
import { useCamera } from './useCamera'
import { useLiveReadout } from './useLiveReadout'

type Capture = { samples: Rgb[]; thumbnail: string }

type ScannerProps = {
  onComplete: (detection: Detection) => void
  onCancel: () => void
}

export const Scanner = ({ onComplete, onCancel }: ScannerProps) => {
  const [stepIndex, setStepIndex] = useState(0)
  const [captures, setCaptures] = useState<Partial<Record<Face, Capture>>>({})
  const [frame, setFrame] = useState<Frame>()
  const [uploadError, setUploadError] = useState<string>()
  const [videoSize, setVideoSize] = useState({ width: 1, height: 1 })
  const [autoCapture, setAutoCapture] = useState(true)
  const [justCaptured, setJustCaptured] = useState<Face>()
  const fileInput = useRef<HTMLInputElement>(null)
  const camera = useCamera(true)
  const steps = scanSteps()
  const step = steps[stepIndex]
  const allCaptured = FACES.every((face) => captures[face])
  const overlay = defaultSquare(videoSize.width, videoSize.height)

  const capture = () => {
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

  const saveCapture = (samples: Rgb[], thumbnail: string) => {
    const next = { ...captures, [step.face]: { samples, thumbnail } }
    setCaptures(next)
    setFrame(undefined)
    const remaining = steps.findIndex((s, i) => i > stepIndex && !next[s.face])
    const firstMissing = steps.findIndex((s) => !next[s.face])
    setStepIndex(remaining !== -1 ? remaining : firstMissing !== -1 ? firstMissing : stepIndex)
  }

  const confirm = (samples: Rgb[]) => {
    if (!frame) return
    saveCapture(samples, frame.url)
    setJustCaptured(undefined)
  }

  /** Auto-capture: the face has read steadily and its centre is the colour this step expects. */
  const captureIfExpected = (guesses: Color[]) => {
    const video = camera.videoRef.current
    if (!autoCapture || frame || captures[step.face] || guesses[4] !== FACE_COLOR[step.face] || !video) return
    const still = frameFromVideo(video)
    saveCapture(sampleFace(still.pixels, defaultSquare(still.width, still.height)), still.url)
    setJustCaptured(step.face)
  }

  const liveGuesses = useLiveReadout(
    camera.videoRef,
    camera.state === 'live' && frame === undefined && !allCaptured,
    captureIfExpected,
  )

  const finish = () => {
    const samples = FACES.flatMap((face) => captures[face]?.samples ?? [])
    onComplete(classifyStickers(samples))
  }

  return (
    <section className="scanner">
      <ol className="scan-steps" aria-label="Faces to photograph">
        {steps.map((s, i) => {
          const done = captures[s.face]
          return (
            <li key={s.face}>
              <button
                type="button"
                className={['scan-chip', i === stepIndex ? 'scan-chip--current' : '', done ? 'scan-chip--done' : ''].join(' ')}
                onClick={() => {
                  setFrame(undefined)
                  setStepIndex(i)
                }}
                aria-label={`${faceColorName(s.face)} face${done ? ', photographed' : ''}`}
              >
                {done ? <img src={done.thumbnail} alt="" /> : <span className="chip-swatch" style={{ background: colorHex(FACE_COLOR[s.face]) }} />}
              </button>
            </li>
          )
        })}
      </ol>

      <div className="step-card">
        <p className="step-count">
          Photo {stepIndex + 1} of 6: the {FACE_NAME[step.face]} ({faceColorName(step.face)}) face
        </p>
        <p>{step.instruction}</p>
      </div>

      {camera.state !== 'unavailable' && (
        <div className="frame frame--live" hidden={frame !== undefined}>
          <video
            ref={camera.videoRef}
            playsInline
            muted
            aria-label="Camera preview"
            onLoadedMetadata={(event) =>
              setVideoSize({ width: event.currentTarget.videoWidth, height: event.currentTarget.videoHeight })
            }
          />
          <div
            className="grid-overlay"
            style={{
              left: `${(overlay.x / videoSize.width) * 100}%`,
              top: `${(overlay.y / videoSize.height) * 100}%`,
              width: `${(overlay.size / videoSize.width) * 100}%`,
              height: `${(overlay.size / videoSize.height) * 100}%`,
            }}
            aria-hidden="true"
          >
            {Array.from({ length: 9 }, (_, i) => (
              <span key={i} className="grid-cell">
                {liveGuesses && <span className="grid-dot" style={{ background: colorHex(liveGuesses[i]) }} />}
              </span>
            ))}
          </div>
        </div>
      )}

      {frame ? (
        <FrameAdjuster
          key={frame.url}
          frame={frame}
          face={step.face}
          initialSquare={defaultSquare(frame.width, frame.height)}
          onConfirm={confirm}
          onRetake={() => setFrame(undefined)}
        />
      ) : (
        <>
          {camera.state === 'live' && (
            <label className="auto-capture">
              <input type="checkbox" checked={autoCapture} onChange={(event) => setAutoCapture(event.target.checked)} />
              Capture automatically when the face is steady
            </label>
          )}
          {justCaptured && (
            <p className="captured" role="status">
              Got the {faceColorName(justCaptured)} face{allCaptured ? '. All six done!' : '. Now the next one.'}
            </p>
          )}
          {camera.error && <p className="warning">{camera.error}</p>}
          {uploadError && <p className="warning">{uploadError}</p>}
          <div className="actions">
            <button type="button" onClick={onCancel}>Back</button>
            <button type="button" onClick={() => fileInput.current?.click()}>Upload photo</button>
            {camera.state === 'live' && (
              <button type="button" className="primary" onClick={capture}>
                Take photo
              </button>
            )}
            {allCaptured && (
              <button type="button" className="primary" onClick={finish}>
                Read colours →
              </button>
            )}
          </div>
          <input ref={fileInput} type="file" accept="image/*" hidden onChange={upload} />
          <p className="hint">
            Fill the grid with the face, in even light without strong glare. You can tap a face above to retake it.
          </p>
        </>
      )}
    </section>
  )
}
