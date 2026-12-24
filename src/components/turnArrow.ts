import { CatmullRomCurve3, ConeGeometry, DoubleSide, Group, Matrix4, Mesh, MeshBasicMaterial, TubeGeometry, Vector3 } from 'three'
import { FACE_NORMAL, moveAngle } from '../cube/geometry'
import type { Move } from '../cube/moves'

/** Just outside the cube's corners, so the arrow is never inside the cube. */
const RADIUS = 2.3
const SPAN = { quarter: 1, half: 1.75 }
/** Sets the arc back a little, so the head stays on the side you can see. */
const HEAD_SHARE = 0.38

const arcPoint = (angle: number) => new Vector3(Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS, 0)

/**
 * A curved arrow that hugs the layer about to turn, on the side facing the camera,
 * so the direction is clear even for the back, left and bottom faces.
 */
export class TurnArrow {
  readonly group = new Group()
  private readonly material = new MeshBasicMaterial({ color: '#f3f3f0', transparent: true, opacity: 0, side: DoubleSide })
  private readonly shapes: Record<'quarter' | 'half', Group>
  private readonly disposables: { dispose: () => void }[] = [this.material]
  private move?: Move

  constructor() {
    this.shapes = { quarter: this.build(SPAN.quarter), half: this.build(SPAN.half) }
    this.group.add(this.shapes.quarter, this.shapes.half)
    this.group.matrixAutoUpdate = false
    this.group.visible = false
  }

  point(move: Move | undefined) {
    this.move = move
    if (!move) return
    this.shapes.quarter.visible = move.turn !== 'half'
    this.shapes.half.visible = move.turn === 'half'
  }

  /** Moves the arrow round to face the camera and fades it. Returns true while still fading. */
  update(camera: Vector3, fade: number): boolean {
    const target = this.move ? 0.95 : 0
    this.material.opacity += (target - this.material.opacity) * fade
    const settled = Math.abs(target - this.material.opacity) < 0.01
    if (settled) this.material.opacity = target
    this.group.visible = this.material.opacity > 0
    if (this.move) {
      const normal = new Vector3(...FACE_NORMAL[this.move.face])
      const towards = camera.clone().addScaledVector(normal, -camera.dot(normal)).normalize()
      const along = normal.clone().cross(towards).multiplyScalar(Math.sign(moveAngle(this.move)))
      this.group.matrix.copy(new Matrix4().makeBasis(towards, along, normal).setPosition(normal))
    }
    return !settled
  }

  dispose() {
    this.disposables.forEach((item) => item.dispose())
  }

  private build(span: number): Group {
    const end = span * HEAD_SHARE
    const points = Array.from({ length: 25 }, (_, i) => arcPoint(end - span + (span * i) / 24))
    const tube = new TubeGeometry(new CatmullRomCurve3(points), 48, 0.03, 8)
    const cone = new ConeGeometry(0.13, 0.32, 20)
    this.disposables.push(tube, cone)
    const head = new Mesh(cone, this.material)
    head.position.copy(arcPoint(end + 0.05))
    head.rotation.z = end + 0.05
    const shape = new Group()
    shape.add(new Mesh(tube, this.material), head)
    return shape
  }
}
