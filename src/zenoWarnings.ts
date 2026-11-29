import { engine, Entity, Material, MaterialTransparencyMode, MeshRenderer, Transform } from '@dcl/sdk/ecs'
import { Color4, Vector3 } from '@dcl/sdk/math'

// Ground marks for the Warlord's area attacks: a red disc shows the whole danger zone and a brighter one grows inside it;
// the blow lands when the inner disc reaches the edge. Decoration only (no colliders): the server decides who is hit.
interface Warning { zone: Entity; fill: Entity; radius: number; age: number; duration: number }
const warnings = new Map<string, Warning>()
let running = false

function disc(x: number, y: number, z: number, diameter: number, alpha: number) {
  const entity = engine.addEntity()
  Transform.create(entity, { position: Vector3.create(x, y, z), scale: Vector3.create(diameter, 0.04, diameter) })
  MeshRenderer.setCylinder(entity, 0.5, 0.5)
  Material.setPbrMaterial(entity, { albedoColor: Color4.create(1, 0.12, 0.08, alpha), emissiveColor: { r: 1, g: 0.15, b: 0.05 }, emissiveIntensity: 1.2, transparencyMode: MaterialTransparencyMode.MTM_ALPHA_BLEND, castShadows: false })
  return entity
}
export function hideWarning(id: string) {
  const warning = warnings.get(id)
  if (!warning) return
  engine.removeEntity(warning.zone); engine.removeEntity(warning.fill)
  warnings.delete(id)
}
export function showWarning(id: string, x: number, y: number, z: number, radius: number, durationMs: number) {
  hideWarning(id)
  warnings.set(id, { zone: disc(x, y + 0.12, z, radius * 2, 0.22), fill: disc(x, y + 0.16, z, 0.2, 0.45), radius, age: 0, duration: Math.max(0.1, durationMs / 1000) })
  if (running) return
  running = true
  engine.addSystem(dt => {
    for (const [key, warning] of [...warnings]) {
      warning.age += dt
      const t = Math.min(1, warning.age / warning.duration), size = Math.max(0.2, warning.radius * 2 * t)
      Transform.getMutable(warning.fill).scale = Vector3.create(size, 0.04, size)
      if (warning.age > warning.duration + 0.25) hideWarning(key)
    }
  }, undefined, 'pandora-zeno-warnings')
}
