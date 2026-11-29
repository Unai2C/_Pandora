import { Animator, engine, Entity, GltfContainer, Transform } from '@dcl/sdk/ecs'
import { Quaternion, Vector3 } from '@dcl/sdk/math'
import { EnemyProgress, getEnemies, getPlayer } from './gameState'
import { COMPANIONS, HACK } from './shared/companions'
import { SENTINELS } from './shared/testEnemy'

// The active companion: a small copy of its agent that follows the player, a little behind and to the right.
let follower: Entity | undefined
let shown = ''
const HEIGHT = 0.55          // metres: companions are shown small, about 55 cm tall, whatever the agent's world size
const hidden = () => Vector3.create(0, -10, 0)

function playerPose() {
  const transform = Transform.getOrNull(engine.PlayerEntity)
  return transform && { position: transform.position, rotation: transform.rotation }
}

// The closest hackable agent in reach that the player does not have yet (drives the HACK button).
export function nearestHackable(): EnemyProgress | undefined {
  const player = playerPose(), owned = getPlayer().companions?.owned ?? []
  if (!player) return undefined
  let best: EnemyProgress | undefined, bestDistance: number = HACK.range
  for (const enemy of getEnemies()) {
    if (!COMPANIONS[enemy.id] || owned.includes(enemy.id) || enemy.health <= 0) continue
    const distance = Math.hypot(enemy.position.x - player.position.x, enemy.position.z - player.position.z)
    if (distance <= bestDistance) { best = enemy; bestDistance = distance }
  }
  return best
}

export function setupCompanionFollower() {
  follower = engine.addEntity()
  Transform.create(follower, { position: hidden(), scale: Vector3.Zero() })
  let age = 0
  engine.addSystem(dt => {
    if (!follower) return
    const active = getPlayer().companions?.active ?? '', player = playerPose()
    if (!active || !player || getPlayer().tutorialStage < 6) {
      if (shown) { shown = ''; Transform.getMutable(follower).scale = Vector3.Zero(); Transform.getMutable(follower).position = hidden() }
      return
    }
    const config = SENTINELS.find(agent => agent.id === active)
    if (!config) return
    const transform = Transform.getMutable(follower), scale = config.scale * (HEIGHT / config.bodyTop)
    if (shown !== active) {
      shown = active
      GltfContainer.createOrReplace(follower, { src: 'assets/scene/modelos/Agentes/' + active + '_anim.glb', visibleMeshesCollisionMask: 0, invisibleMeshesCollisionMask: 0 })
      Animator.createOrReplace(follower, { states: [{ clip: 'Idle', playing: true, loop: true, shouldReset: false, speed: 1, weight: 1 }] })
      transform.position = Vector3.create(player.position.x, player.position.y + HEIGHT, player.position.z)
    }
    age += Math.max(0, dt)
    transform.scale = Vector3.create(scale, scale, scale)
    // Behind and to the right of where the avatar faces, floating slightly like the other agents.
    const offset = Vector3.rotate(Vector3.create(1.3, 0, -1.2), player.rotation)
    const goal = Vector3.create(player.position.x + offset.x, player.position.y + HEIGHT * 0.9 + 0.08 * Math.sin(age * 2.2), player.position.z + offset.z)
    const k = Math.min(1, Math.max(0, dt) * 4)
    const dx = goal.x - transform.position.x, dz = goal.z - transform.position.z
    transform.position = Vector3.create(transform.position.x + dx * k, transform.position.y + (goal.y - transform.position.y) * k, transform.position.z + dz * k)
    if (Math.hypot(dx, dz) > 0.15) transform.rotation = Quaternion.fromEulerDegrees(0, Math.atan2(dx, dz) * 180 / Math.PI, 0)
    else transform.rotation = player.rotation
  }, undefined, 'pandora-companion-follower')
}
