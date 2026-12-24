import {
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  MathUtils,
  NeutralToneMapping,
  PCFShadowMap,
  PMREMGenerator,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Spherical,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { FACE_COLOR, type Face } from '../cube/colors'
import { FACE_NORMAL, isInLayer, moveAngle } from '../cube/geometry'
import type { Move } from '../cube/moves'
import { colorHex } from '../cube/scheme'
import { buildCubeModel, type Cubie } from './cubeModel'
import { TurnArrow } from './turnArrow'

export type SceneAnimation = { id: number; move: Move; durationMs: number }

/** Where the camera rests. 'below' shows the bottom face, where the last layer is solved. */
export type CameraView = 'front' | 'below'

export type SceneOptions = {
  /** Slow float and sway, for cubes that are on show rather than being worked on. */
  floating: boolean
  /** 'full' = drag and zoom, 'orbit' = drag sideways while the page can still scroll. */
  interaction: 'full' | 'orbit' | 'none'
}

export type SceneState = {
  facelets: string
  /** One character per sticker; '0' greys it out. Leave out to show every colour. */
  mask?: string
  /** The move about to be made: its layer stays bright and gets a direction arrow. */
  nextMove?: Move
  animation?: SceneAnimation
  onAnimationEnd: () => void
}

/** Brightness of the layers that are not about to turn, in linear light. */
const DIM = 0.2
const GREYED = new Color('#4a4d56')
const FADE_RATE = 12
const VIEW_POSITION: Record<CameraView, Vector3> = {
  front: new Vector3(5.2, 4.35, 6.9),
  below: new Vector3(5.2, -4.7, 6.7),
}
const VIEW_MOVE_MS = 520
const FIELD_OF_VIEW = 32

const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Starts at speed and settles gently, like a layer being flicked and caught. */
const easeTurn = (t: number) => {
  const flick = 1 - (1 - t) ** 3
  return flick * 0.55 + easeInOutCubic(t) * 0.45
}

/**
 * A small imperative three.js scene for the cube. It draws only when something
 * changes, so a cube at rest costs nothing.
 */
export class CubeScene {
  private readonly host: HTMLElement
  private readonly options: SceneOptions
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 0.1, 100)
  private readonly controls: OrbitControls
  private readonly environment: WebGLRenderTarget
  private readonly model = buildCubeModel()
  private readonly cube = new Group()
  private readonly pivot = new Group()
  private readonly arrow = new TurnArrow()
  private readonly baseColors: Color[] = Array.from({ length: 54 }, () => new Color())
  private readonly resizeObserver: ResizeObserver
  private readonly visibilityObserver: IntersectionObserver
  private animation?: SceneAnimation & { axis: Vector3; startedAt?: number; ended: boolean }
  private onAnimationEnd?: () => void
  private viewMove?: { from: Spherical; to: Spherical; startedAt?: number }
  private lastTime = 0
  private onScreen = true
  private fading = true
  private dirty = true

  constructor(host: HTMLElement, options: SceneOptions) {
    this.host = host
    this.options = options
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    // Keeps product colours true, so the tiles match the 2D net and the real stickers.
    this.renderer.toneMapping = NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = PCFShadowMap
    host.appendChild(this.renderer.domElement)

    const generator = new PMREMGenerator(this.renderer)
    this.environment = generator.fromScene(new RoomEnvironment(), 0.04)
    generator.dispose()
    this.scene.environment = this.environment.texture
    this.scene.environmentIntensity = 0.55
    this.addLights()

    this.model.cubies.forEach((cubie) => this.cube.add(cubie.group))
    this.cube.add(this.pivot, this.arrow.group)
    this.scene.add(this.cube)

    this.camera.position.copy(VIEW_POSITION.front)
    this.controls = this.createControls()
    this.controls.update()

    this.resizeObserver = new ResizeObserver(this.resize)
    this.resizeObserver.observe(host)
    this.visibilityObserver = new IntersectionObserver(([entry]) => {
      this.onScreen = entry.isIntersecting
    })
    this.visibilityObserver.observe(host)
    this.resize()
    this.renderer.setAnimationLoop(this.tick)
  }

  /** Shows a state. With an animation, the named layer turns away from this state. */
  show({ facelets, mask, nextMove, animation, onAnimationEnd }: SceneState) {
    this.onAnimationEnd = onAnimationEnd
    if (animation?.id !== this.animation?.id) this.startAnimation(animation)
    this.arrow.point(this.animation ? undefined : nextMove)
    for (let i = 0; i < this.baseColors.length; i++) {
      if (mask?.[i] === '0') this.baseColors[i].copy(GREYED)
      else this.baseColors[i].set(colorHex(FACE_COLOR[facelets[i] as Face]))
    }
    for (const cubie of this.model.cubies) {
      cubie.targetLevel = !nextMove || isInLayer(cubie.position, nextMove.face) ? 1 : DIM
      this.paint(cubie)
    }
    this.fading = true
  }

  lookFrom(view: CameraView, instant = false) {
    if (instant) {
      this.camera.position.copy(VIEW_POSITION[view]).multiplyScalar(this.fitScale())
      this.controls.update()
      this.invalidate()
      return
    }
    const from = new Spherical().setFromVector3(this.camera.position)
    const to = new Spherical().setFromVector3(VIEW_POSITION[view])
    to.radius *= this.fitScale()
    // Go the short way round.
    from.theta = to.theta + MathUtils.euclideanModulo(from.theta - to.theta + Math.PI, Math.PI * 2) - Math.PI
    this.viewMove = { from, to }
  }

  dispose() {
    this.renderer.setAnimationLoop(null)
    this.resizeObserver.disconnect()
    this.visibilityObserver.disconnect()
    this.controls.dispose()
    this.model.dispose()
    this.arrow.dispose()
    this.environment.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private addLights() {
    const key = new DirectionalLight(0xfffaf2, 2.1)
    key.position.set(4.5, 9, 6)
    key.castShadow = true
    key.shadow.mapSize.set(1024, 1024)
    key.shadow.bias = -0.0006
    key.shadow.normalBias = 0.025
    key.shadow.radius = 4
    Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 4, far: 18 })
    const rim = new DirectionalLight(0xdfe8ff, 0.9)
    rim.position.set(-7, 2, -5)
    const lift = new DirectionalLight(0xffffff, 0.7)
    lift.position.set(2, -7, 5)
    this.scene.add(new HemisphereLight(0xffffff, 0x3a3d46, 0.5), key, rim, lift)
  }

  private createControls(): OrbitControls {
    const { interaction } = this.options
    const canvas = this.renderer.domElement
    const controls = new OrbitControls(this.camera, canvas)
    controls.enabled = interaction !== 'none'
    controls.enablePan = false
    controls.enableZoom = interaction === 'full'
    controls.minDistance = 6.5
    controls.maxDistance = 16
    controls.zoomSpeed = 0.7
    controls.rotateSpeed = 0.75
    controls.enableDamping = true
    controls.dampingFactor = 0.09
    controls.addEventListener('change', this.invalidate)
    controls.addEventListener('start', () => (this.viewMove = undefined))
    if (interaction === 'orbit') canvas.style.touchAction = 'pan-y'
    if (interaction === 'none') canvas.style.touchAction = 'auto'
    return controls
  }

  private startAnimation(animation: SceneAnimation | undefined) {
    this.pivot.quaternion.identity()
    for (const cubie of this.model.cubies) this.cube.add(cubie.group)
    if (!animation) {
      this.animation = undefined
      return
    }
    for (const cubie of this.model.cubies) {
      if (isInLayer(cubie.position, animation.move.face)) this.pivot.add(cubie.group)
    }
    this.animation = { ...animation, axis: new Vector3(...FACE_NORMAL[animation.move.face]), ended: false }
  }

  private paint(cubie: Cubie) {
    for (const { index, material } of cubie.tiles) {
      material.color.copy(this.baseColors[index]).multiplyScalar(cubie.level)
    }
  }

  private readonly invalidate = () => {
    this.dirty = true
  }

  /** Narrow stages need the camera further back so the cube still fits sideways. */
  private fitScale(): number {
    return this.camera.aspect < 1 ? Math.min(1.5, 1 / this.camera.aspect) : 1
  }

  private readonly resize = () => {
    const { clientWidth: width, clientHeight: height } = this.host
    if (width === 0 || height === 0) return
    this.renderer.setSize(width, height, false)
    const previousScale = this.fitScale()
    this.camera.aspect = width / height
    this.camera.position.multiplyScalar(this.fitScale() / previousScale)
    this.camera.updateProjectionMatrix()
    this.controls.update()
    // Resizing clears the canvas, so draw now rather than flash an empty frame.
    this.renderer.render(this.scene, this.camera)
  }

  private advanceTurn(time: number) {
    const { animation } = this
    if (!animation || animation.ended) return
    animation.startedAt ??= time
    const progress = Math.min(1, (time - animation.startedAt) / animation.durationMs)
    this.pivot.quaternion.copy(
      new Quaternion().setFromAxisAngle(animation.axis, moveAngle(animation.move) * easeTurn(progress)),
    )
    this.dirty = true
    if (progress >= 1) {
      animation.ended = true
      this.onAnimationEnd?.()
    }
  }

  private advanceView(time: number) {
    const { viewMove } = this
    if (!viewMove) return
    viewMove.startedAt ??= time
    const progress = Math.min(1, (time - viewMove.startedAt) / VIEW_MOVE_MS)
    const k = easeInOutCubic(progress)
    const { from, to } = viewMove
    this.camera.position.setFromSphericalCoords(
      MathUtils.lerp(from.radius, to.radius, k),
      MathUtils.lerp(from.phi, to.phi, k),
      MathUtils.lerp(from.theta, to.theta, k),
    )
    this.dirty = true
    if (progress >= 1) this.viewMove = undefined
  }

  private advanceFades(seconds: number) {
    if (!this.fading) return
    const fade = 1 - Math.exp(-seconds * FADE_RATE)
    let moving = this.arrow.update(this.camera.position, fade)
    for (const cubie of this.model.cubies) {
      if (cubie.level === cubie.targetLevel) continue
      cubie.level += (cubie.targetLevel - cubie.level) * fade
      if (Math.abs(cubie.targetLevel - cubie.level) < 0.005) cubie.level = cubie.targetLevel
      else moving = true
      this.paint(cubie)
    }
    this.fading = moving
    this.dirty = true
  }

  private readonly tick = (time: number) => {
    const seconds = Math.min(0.1, (time - this.lastTime) / 1000)
    this.lastTime = time
    if (!this.onScreen) {
      // Off screen, a turn has nothing to show, but the player still waits for it to end.
      this.advanceTurn(time)
      return
    }
    this.advanceTurn(time)
    this.advanceView(time)
    this.controls.update()
    this.advanceFades(seconds)
    if (this.options.floating) {
      this.cube.position.y = Math.sin(time / 1500) * 0.07
      this.cube.rotation.y = Math.sin(time / 4200) * 0.22
      this.cube.rotation.x = Math.sin(time / 5300) * 0.05
      this.dirty = true
    }
    if (!this.dirty) return
    this.dirty = false
    if (!this.fading) this.arrow.update(this.camera.position, 1)
    this.renderer.render(this.scene, this.camera)
  }
}
