import {
  AmbientLight,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { FACE_COLOR, type Face } from '../cube/colors'
import { colorHex } from '../cube/scheme'
import { FACE_NORMAL, STICKER_PLACEMENTS, isInLayer, moveAngle, type Vec3 } from '../cube/geometry'
import type { Move } from '../cube/moves'

export type SceneAnimation = { id: number; move: Move; durationMs: number }

type Cubie = { position: Vec3; group: Group; stickers: { index: number; material: MeshStandardMaterial }[] }

/** Applied in linear colour space, so it looks about 35% as bright. */
const DIM = 0.12
const CAMERA_POSITION = new Vector3(4.2, 3.6, 5.6)
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)

/** Rotation that turns a plane facing +z so it faces the given normal. */
const planeRotation = ([x, y, z]: Vec3): [number, number, number] => {
  if (x !== 0) return [0, (x * Math.PI) / 2, 0]
  if (y !== 0) return [(-y * Math.PI) / 2, 0, 0]
  return [0, z > 0 ? 0 : Math.PI, 0]
}

const buildCubies = (bodyGeometry: RoundedBoxGeometry, stickerGeometry: PlaneGeometry): Cubie[] => {
  const bodyMaterial = new MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.6 })
  const byKey = new Map<string, Cubie>()
  STICKER_PLACEMENTS.forEach(({ cubie, normal }, index) => {
    const key = cubie.join()
    let entry = byKey.get(key)
    if (!entry) {
      const group = new Group()
      group.position.set(...cubie)
      group.add(new Mesh(bodyGeometry, bodyMaterial))
      entry = { position: cubie, group, stickers: [] }
      byKey.set(key, entry)
    }
    const material = new MeshStandardMaterial({ roughness: 0.45 })
    const sticker = new Mesh(stickerGeometry, material)
    sticker.position.set(normal[0] * 0.485, normal[1] * 0.485, normal[2] * 0.485)
    sticker.rotation.set(...planeRotation(normal))
    entry.group.add(sticker)
    entry.stickers.push({ index, material })
  })
  return [...byKey.values()]
}

/**
 * A small imperative three.js scene for the cube. Plain three (rather than a React
 * renderer) keeps the bundle to the classes actually used.
 */
export class CubeScene {
  private readonly renderer: WebGLRenderer
  private readonly scene = new Scene()
  private readonly camera = new PerspectiveCamera(34, 1, 0.1, 100)
  private readonly controls: OrbitControls
  private readonly cubies: Cubie[]
  private readonly pivot = new Group()
  private readonly resizeObserver: ResizeObserver
  private readonly disposables: { dispose: () => void }[] = []
  private animation?: SceneAnimation & { axis: Vector3; startedAt?: number; ended: boolean }
  private onAnimationEnd?: () => void
  private dirty = true
  private readonly host: HTMLElement

  constructor(host: HTMLElement) {
    this.host = host
    this.renderer = new WebGLRenderer({ antialias: true, alpha: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    host.appendChild(this.renderer.domElement)

    this.camera.position.copy(CAMERA_POSITION)
    this.camera.lookAt(0, 0, 0)
    this.scene.add(new AmbientLight(0xffffff, 1.6))
    const key = new DirectionalLight(0xffffff, 1.4)
    key.position.set(5, 8, 6)
    const fill = new DirectionalLight(0xffffff, 0.5)
    fill.position.set(-6, -4, -5)
    this.scene.add(key, fill, this.pivot)

    const bodyGeometry = new RoundedBoxGeometry(0.96, 0.96, 0.96, 3, 0.08)
    const stickerGeometry = new PlaneGeometry(0.8, 0.8)
    this.disposables.push(bodyGeometry, stickerGeometry)
    this.cubies = buildCubies(bodyGeometry, stickerGeometry)
    this.cubies.forEach((cubie) => this.scene.add(cubie.group))

    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
    this.controls.enablePan = false
    this.controls.enableZoom = false
    this.controls.rotateSpeed = 0.8
    this.controls.addEventListener('change', this.invalidate)

    this.resizeObserver = new ResizeObserver(this.resize)
    this.resizeObserver.observe(host)
    this.resize()
    this.renderer.setAnimationLoop(this.tick)
  }

  /** Shows a state. With an animation, the named layer turns away from this state. */
  show(facelets: string, highlightFace: Face | undefined, animation: SceneAnimation | undefined, onAnimationEnd: () => void) {
    this.onAnimationEnd = onAnimationEnd
    if (animation?.id !== this.animation?.id) this.startAnimation(animation)
    const turning = this.animation?.move.face
    for (const cubie of this.cubies) {
      const dimmed = !turning && highlightFace !== undefined && !isInLayer(cubie.position, highlightFace)
      for (const { index, material } of cubie.stickers) {
        material.color.set(colorHex(FACE_COLOR[facelets[index] as Face]))
        if (dimmed) material.color.multiplyScalar(DIM)
      }
    }
    this.invalidate()
  }

  resetView() {
    this.controls.reset()
    this.camera.position.copy(CAMERA_POSITION)
    this.camera.lookAt(0, 0, 0)
    this.invalidate()
  }

  dispose() {
    this.renderer.setAnimationLoop(null)
    this.resizeObserver.disconnect()
    this.controls.dispose()
    this.cubies.forEach((cubie) => cubie.stickers.forEach(({ material }) => material.dispose()))
    this.disposables.forEach((item) => item.dispose())
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }

  private startAnimation(animation: SceneAnimation | undefined) {
    this.pivot.quaternion.identity()
    for (const cubie of this.cubies) this.scene.add(cubie.group)
    if (!animation) {
      this.animation = undefined
      return
    }
    for (const cubie of this.cubies) {
      if (isInLayer(cubie.position, animation.move.face)) this.pivot.add(cubie.group)
    }
    this.animation = { ...animation, axis: new Vector3(...FACE_NORMAL[animation.move.face]), ended: false }
  }

  private readonly invalidate = () => {
    this.dirty = true
  }

  private readonly resize = () => {
    const { clientWidth: width, clientHeight: height } = this.host
    if (width === 0 || height === 0) return
    this.renderer.setSize(width, height, false)
    this.renderer.domElement.style.width = '100%'
    this.renderer.domElement.style.height = '100%'
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.invalidate()
  }

  private readonly tick = (time: number) => {
    const animation = this.animation
    if (animation && !animation.ended) {
      animation.startedAt ??= time
      const progress = Math.min(1, (time - animation.startedAt) / animation.durationMs)
      const angle = moveAngle(animation.move) * easeInOutCubic(progress)
      this.pivot.quaternion.copy(new Quaternion().setFromAxisAngle(animation.axis, angle))
      this.dirty = true
      if (progress >= 1) {
        animation.ended = true
        this.onAnimationEnd?.()
      }
    }
    if (!this.dirty) return
    this.dirty = false
    this.renderer.render(this.scene, this.camera)
  }
}
