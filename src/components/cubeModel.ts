import { ExtrudeGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, Shape, type BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { STICKER_PLACEMENTS, type Vec3 } from '../cube/geometry'

export type Tile = { index: number; material: MeshPhysicalMaterial }
export type Cubie = {
  position: Vec3
  group: Group
  tiles: Tile[]
  /** Brightness now and where it is heading, so layers fade rather than flick. */
  level: number
  targetLevel: number
}

const TILE_SIZE = 0.8
const TILE_RADIUS = 0.13
const TILE_BEVEL = 0.02

/** Rotation that turns a shape facing +z so it faces the given normal. */
const faceRotation = ([x, y, z]: Vec3): [number, number, number] => {
  if (x !== 0) return [0, (x * Math.PI) / 2, 0]
  if (y !== 0) return [(-y * Math.PI) / 2, 0, 0]
  return [0, z > 0 ? 0 : Math.PI, 0]
}

const tileGeometry = (): BufferGeometry => {
  const h = TILE_SIZE / 2 - TILE_BEVEL
  const r = TILE_RADIUS
  const shape = new Shape()
  shape.moveTo(-h + r, -h)
  shape.lineTo(h - r, -h)
  shape.quadraticCurveTo(h, -h, h, -h + r)
  shape.lineTo(h, h - r)
  shape.quadraticCurveTo(h, h, h - r, h)
  shape.lineTo(-h + r, h)
  shape.quadraticCurveTo(-h, h, -h, h - r)
  shape.lineTo(-h, -h + r)
  shape.quadraticCurveTo(-h, -h, -h + r, -h)
  return new ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: TILE_BEVEL,
    bevelSize: TILE_BEVEL,
    bevelSegments: 3,
    curveSegments: 6,
  })
}

/** 26 cubies: a dark plastic body with a raised glossy tile per visible sticker. */
export const buildCubeModel = () => {
  const body = new RoundedBoxGeometry(0.985, 0.985, 0.985, 4, 0.09)
  const tile = tileGeometry()
  const plastic = new MeshStandardMaterial({ color: '#0c0d0f', roughness: 0.48, metalness: 0 })
  const byPosition = new Map<string, Cubie>()

  STICKER_PLACEMENTS.forEach(({ cubie: position, normal }, index) => {
    const key = position.join()
    let cubie = byPosition.get(key)
    if (!cubie) {
      const group = new Group()
      group.position.set(...position)
      const mesh = new Mesh(body, plastic)
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
      cubie = { position, group, tiles: [], level: 1, targetLevel: 1 }
      byPosition.set(key, cubie)
    }
    const material = new MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.24 })
    const mesh = new Mesh(tile, material)
    mesh.position.set(normal[0] * 0.488, normal[1] * 0.488, normal[2] * 0.488)
    mesh.rotation.set(...faceRotation(normal))
    mesh.receiveShadow = true
    cubie.group.add(mesh)
    cubie.tiles.push({ index, material })
  })

  const cubies = [...byPosition.values()]
  return {
    cubies,
    dispose: () => {
      body.dispose()
      tile.dispose()
      plastic.dispose()
      cubies.forEach((cubie) => cubie.tiles.forEach(({ material }) => material.dispose()))
    },
  }
}
