import { engine, Entity, GltfContainer, Transform } from '@dcl/sdk/ecs'
import { Quaternion, Vector3 } from '@dcl/sdk/math'
import { playActionSound } from './audio'
import { getEnemies, getHorde, getPlayer } from './gameState'
import { PORTAL, PORTAL_MODEL } from './shared/props'

// The arches the Zeno step out of: one for the village horde (open from the warning until the last Zeno is out) and a smaller
// private one for the training Zeno. They grow open, breathe while open and shrink away.
interface Point { x: number; y: number; z: number; yaw: number }
interface Gate { entity?: Entity; at?: Point; open: number; size: number; age: number }
const village: Gate = { open: 0, size: PORTAL.scale, age: 0 }, training: Gate = { open: 0, size: PORTAL.scale * 0.6, age: 0 }
let practiceId = '', practiceAt: Point | undefined, practiceUntil = 0

function update(gate: Gate, target: Point | undefined, seconds: number) {
  if (target) {
    if (gate.entity === undefined) {
      gate.entity = engine.addEntity()
      Transform.create(gate.entity, { scale: Vector3.Zero() })
      GltfContainer.create(gate.entity, { src: PORTAL_MODEL, visibleMeshesCollisionMask: 0, invisibleMeshesCollisionMask: 0 })
    }
    const moved = !gate.at || gate.at.x !== target.x || gate.at.z !== target.z
    if (moved) {
      gate.at = target; gate.open = 0
      const transform = Transform.getMutable(gate.entity)
      transform.position = Vector3.create(target.x, target.y, target.z)
      transform.rotation = Quaternion.fromEulerDegrees(0, target.yaw, 0)
      const player = Transform.getOrNull(engine.PlayerEntity)?.position
      if (player && Math.hypot(player.x - target.x, player.z - target.z) < 40) playActionSound('agentRanged')
    }
  }
  if (gate.entity === undefined || (!target && gate.open === 0)) { if (!target) gate.at = undefined; return }
  gate.age += seconds
  gate.open = Math.max(0, Math.min(1, gate.open + seconds * (target ? 1000 / PORTAL.openMs : -1.8)))
  const eased = gate.open * gate.open * (3 - 2 * gate.open), size = gate.size * eased * (1 + 0.012 * Math.sin(gate.age * 5))
  Transform.getMutable(gate.entity).scale = Vector3.create(size, size, size)
}

export function setupZenoPortal() {
  engine.addSystem(dt => {
    const seconds = Math.max(0, Math.min(dt, 0.1)), now = Date.now()
    const practice = getEnemies().find(enemy => enemy.id.startsWith('zeno-practice-') && enemy.health > 0) as (ReturnType<typeof getEnemies>[number] & { appearUntil?: number }) | undefined
    const player = Transform.getOrNull(engine.PlayerEntity)?.position
    if (practice && player && practice.id + practice.appearUntil !== practiceId && (practice.appearUntil ?? 0) > now) {
      practiceId = practice.id + practice.appearUntil
      const dx = player.x - practice.position.x, dz = player.z - practice.position.z, length = Math.hypot(dx, dz) || 1
      practiceAt = { x: practice.position.x - dx / length * 1.2, y: practice.position.y, z: practice.position.z - dz / length * 1.2, yaw: Math.atan2(dx, dz) * 180 / Math.PI }
      practiceUntil = (practice.appearUntil ?? now) + 2000
    }
    update(training, practice && now < practiceUntil ? practiceAt : undefined, seconds)
    // Explorers in the tutorial or in training play apart from the village hordes.
    const apart = getPlayer().tutorialStage < 6 || getPlayer().training > 0
    update(village, apart ? undefined : getHorde().portal, seconds)
  }, undefined, 'pandora-zeno-portal')
}
