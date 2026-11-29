import { Billboard, BillboardMode, engine, Entity, Material, MeshRenderer, TextShape, Transform } from '@dcl/sdk/ecs'
import { Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { playActionSound } from './audio'
import { getPlayer } from './gameState'
import { room } from './shared/pandoraMessages'
import { RUNES, RUNE_CLAIM_RANGE } from './shared/companions'
import { groundHeight } from './shared/terrainGrid'
import { TUTORIAL_DONE } from './shared/tutorial'

// The seven runes hidden on the map: a glowing marker floats at each spot until this explorer has collected it. PLACEHOLDER
// geometry (a spinning gem) until the rune models arrive.
interface Pickup { rune: string; gem: Entity; label: Entity; x: number; y: number; z: number; shown: boolean; asked: number }
export function setupRunePickups() {
  const pickups: Pickup[] = Object.values(RUNES).filter(rune => rune.spot).map(rune => {
    const { x, z, color } = rune.spot!, y = groundHeight(x, z) + 1.1
    const gem = engine.addEntity(), label = engine.addEntity()
    Transform.create(gem, { position: Vector3.create(x, y, z), scale: Vector3.Zero() })
    MeshRenderer.setBox(gem)
    const glow = Color4.create(color[0], color[1], color[2], 1)
    Material.setPbrMaterial(gem, { albedoColor: glow, emissiveColor: glow, emissiveIntensity: 2.5 })
    Transform.create(label, { position: Vector3.create(x, y + 0.8, z), scale: Vector3.Zero() })
    TextShape.create(label, { text: rune.name, fontSize: 3, outlineColor: { r: 0, g: 0, b: 0 }, outlineWidth: 0.25 })
    Billboard.create(label, { billboardMode: BillboardMode.BM_ALL })
    return { rune: rune.id, gem, label, x, y, z, shown: false, asked: 0 }
  })
  let age = 0
  engine.addSystem(dt => {
    age += dt
    const player = getPlayer(), owned = player.companions?.runes ?? [], position = Transform.getOrNull(engine.PlayerEntity)?.position
    for (const pickup of pickups) {
      const visible = player.tutorialStage >= TUTORIAL_DONE && !owned.includes(pickup.rune)
      if (visible !== pickup.shown) {
        pickup.shown = visible
        Transform.getMutable(pickup.gem).scale = visible ? Vector3.create(0.35, 0.4, 0.12) : Vector3.Zero()
        Transform.getMutable(pickup.label).scale = visible ? Vector3.create(0.7, 0.7, 0.7) : Vector3.Zero()
        if (!visible && owned.includes(pickup.rune)) playActionSound('pickup')
      }
      if (!visible) continue
      const transform = Transform.getMutable(pickup.gem)
      transform.position = Vector3.create(pickup.x, pickup.y + 0.12 * Math.sin(age * 2), pickup.z)
      transform.rotation = Quaternion.fromEulerDegrees(0, (age * 70) % 360, 0)
      if (position && Date.now() - pickup.asked > 2000 && Math.hypot(position.x - pickup.x, position.z - pickup.z) <= RUNE_CLAIM_RANGE - 1) {
        pickup.asked = Date.now()
        void room.send('runeClaimRequest', { rune: pickup.rune }).catch(error => console.error('[Pandora] Rune claim failed:', error))
      }
    }
  }, undefined, 'pandora-rune-pickups')
}
