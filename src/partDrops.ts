import { Animator, engine, Entity, GltfContainer, ColliderLayer, InputAction, pointerEventsSystem, Transform } from '@dcl/sdk/ecs'
import { Quaternion, Vector3 } from '@dcl/sdk/math'
import { room } from './shared/pandoraMessages'
import { playActionSound } from './audio'
import { spawnImpact } from './impactEffects'
import { RUNE_BONUS, hasRune } from './shared/companions'
import { getPlayer } from './gameState'
import { PART_LIFETIME_MS, PART_MODELS, PART_NAMES, PART_PICKUP_RANGE, PartType, ZENO_CELL_MODEL } from './shared/workbench'

// Shards and parts an agent dropped for this player. Each bursts out of the agent in an arc, lands, then floats and spins
// where it fell until it is picked up (walk close, or tap/click it): the server grants it once (partClaimed) and the item
// flies into the player with a flash and a sound. A drop nobody claims pulses near the end and vanishes (partExpired).
type Point = { x: number; y: number; z: number }
type Stage = 'waiting' | 'arc' | 'idle' | 'collect' | 'vanish'
interface Drop { entity: Entity; shard: boolean; scale: number; from: Point; land: Point; stage: Stage; age: number; life: number; spin: number; lastRequest: number; start: Point }
const drops = new Map<string, Drop>()
const SHARD_MODEL = 'assets/scene/modelos/Agentes/Memory_Shard_anim.glb'
const HOVER = 0.55, SPIN = 90, RETRY_MS = 1200
const WAIT = 0.35, ARC = 0.8, ARC_HEIGHT = 1.4, COLLECT = 0.35, VANISH = 0.4, BLINK_FROM = 10
const hidden = () => Vector3.create(0, -10, 0)
const chest = (): Point | undefined => { const p = Transform.getOrNull(engine.PlayerEntity)?.position; return p && { x: p.x, y: p.y + 1.1, z: p.z } }

function play(entity: Entity, clip: string) { if (Animator.has(entity)) Animator.playSingleAnimation(entity, clip, true) }
function claim(id: string) {
  const drop = drops.get(id)
  if (!drop || drop.stage !== 'idle') return
  drop.lastRequest = Date.now()
  void room.send('claimPartRequest', { id }).catch(error => console.error('[Pandora] Part claim failed:', error))
}
function removeDrop(id: string) {
  const drop = drops.get(id)
  if (!drop) return
  engine.removeEntity(drop.entity)
  drops.delete(id)
}
function stopInteraction(drop: Drop) {
  pointerEventsSystem.removeOnPointerDown(drop.entity)
  GltfContainer.getMutable(drop.entity).visibleMeshesCollisionMask = 0
}

// True while something is still lying on the ground (or on its way there) for this player.
export function hasLiveDrops() { for (const drop of drops.values()) if (drop.stage !== 'collect' && drop.stage !== 'vanish') return true; return false }

export function setupPartDrops() {
  room.onMessage('partDropped', data => {
    const shard = data.part === 'shard'
    const cell = data.part === 'cell'
    if (drops.has(data.id) || (!shard && !cell && !(data.part in PART_MODELS))) return
    const label = shard ? 'Memory Shard' : cell ? 'Zeno Cell' : PART_NAMES[data.part as PartType]
    const entity = engine.addEntity(), scale = shard ? 0.6 : 1
    Transform.create(entity, { position: hidden(), scale: Vector3.Zero() })
    GltfContainer.create(entity, { src: shard ? SHARD_MODEL : cell ? ZENO_CELL_MODEL : PART_MODELS[data.part as PartType], visibleMeshesCollisionMask: 0, invisibleMeshesCollisionMask: 0 })
    if (shard) Animator.create(entity, { states: ['Drop', 'Float', 'Collect'].map(clip => ({ clip, playing: false, loop: clip === 'Float', shouldReset: false, speed: 1, weight: 1 })) })
    pointerEventsSystem.onPointerDown({ entity, opts: { button: InputAction.IA_POINTER, hoverText: `Pick up ${label}`, maxDistance: 12, maxPlayerDistance: 5 } }, () => claim(data.id))
    const land = { x: data.x, y: data.y + HOVER, z: data.z }
    drops.set(data.id, { entity, shard, scale, from: { x: data.ox, y: data.oy, z: data.oz }, land, stage: 'waiting', age: 0, life: 0, spin: Math.random() * 360, lastRequest: 0, start: land })
  })
  room.onMessage('partClaimed', data => {
    const drop = drops.get(data.id)
    if (!drop || drop.stage === 'collect') return
    const position = Transform.get(drop.entity).position
    drop.start = { x: position.x, y: position.y, z: position.z }
    drop.stage = 'collect'; drop.age = 0
    stopInteraction(drop)
    if (drop.shard) play(drop.entity, 'Collect')
    playActionSound(drop.shard ? 'pickupShard' : 'pickup')
    spawnImpact('shard', 0, () => { const p = Transform.getOrNull(drop.entity)?.position; return p && { x: p.x, y: p.y, z: p.z } })
  })
  room.onMessage('partExpired', data => {
    const drop = drops.get(data.id)
    if (!drop) return
    drop.stage = 'vanish'; drop.age = 0
    stopInteraction(drop)
  })
  engine.addSystem(dt => {
    if (!drops.size) return
    const player = chest(), now = Date.now()
    for (const [id, drop] of [...drops]) {
      drop.age += dt
      const transform = Transform.getMutable(drop.entity), s = drop.scale
      if (drop.stage === 'waiting') {
        // Wait for the burst of the agent's Disappear clip before the item shoots out.
        if (drop.age < WAIT) continue
        drop.stage = 'arc'; drop.age = 0
        play(drop.entity, 'Drop')
        playActionSound('click')
      } else if (drop.stage === 'arc') {
        const t = Math.min(1, drop.age / ARC), lift = 4 * ARC_HEIGHT * t * (1 - t), k = s * (0.3 + 0.7 * t)
        transform.position = Vector3.create(drop.from.x + (drop.land.x - drop.from.x) * t, drop.from.y + (drop.land.y - drop.from.y) * t + lift, drop.from.z + (drop.land.z - drop.from.z) * t)
        transform.scale = Vector3.create(k, k, k)
        transform.rotation = Quaternion.fromEulerDegrees(0, (drop.spin + drop.age * 540) % 360, 0)
        if (t >= 1) {
          drop.stage = 'idle'; drop.age = 0; drop.life = 0
          GltfContainer.getMutable(drop.entity).visibleMeshesCollisionMask = ColliderLayer.CL_POINTER
          play(drop.entity, 'Float')
          spawnImpact('shard', 0, () => ({ x: drop.land.x, y: drop.land.y - HOVER + 0.15, z: drop.land.z }))
        }
      } else if (drop.stage === 'idle') {
        drop.life += dt
        const reach = hasRune(getPlayer().companions, 'reach')
        const remaining = (PART_LIFETIME_MS + (reach ? RUNE_BONUS.lifetimeMs : 0)) / 1000 - drop.life
        // The last seconds pulse so the player knows it is about to be lost.
        const pulse = remaining < BLINK_FROM ? 0.8 + 0.2 * Math.sin(drop.life * (remaining < 4 ? 22 : 12)) : 1
        transform.position = Vector3.create(drop.land.x, drop.land.y + 0.08 * Math.sin(drop.life * 2.4), drop.land.z)
        transform.scale = Vector3.create(s * pulse, s * pulse, s * pulse)
        if (!drop.shard) transform.rotation = Quaternion.fromEulerDegrees(0, (drop.spin + drop.life * SPIN) % 360, 0)
        if (player && now - drop.lastRequest > RETRY_MS && Math.hypot(player.x - drop.land.x, player.z - drop.land.z) <= PART_PICKUP_RANGE + (reach ? RUNE_BONUS.pickupMetres : 0)) claim(id)
      } else if (drop.stage === 'collect') {
        const t = Math.min(1, drop.age / COLLECT), target = player ?? drop.start, e = t * t, k = s * (1 - 0.7 * t)
        transform.position = Vector3.create(drop.start.x + (target.x - drop.start.x) * e, drop.start.y + (target.y - drop.start.y) * e, drop.start.z + (target.z - drop.start.z) * e)
        transform.scale = Vector3.create(k, k, k)
        transform.rotation = Quaternion.fromEulerDegrees(0, (drop.spin + drop.age * 720) % 360, 0)
        if (t >= 1) removeDrop(id)
      } else {
        const t = Math.min(1, drop.age / VANISH), k = s * (1 - t)
        transform.scale = Vector3.create(k, k, k)
        transform.position = Vector3.create(drop.land.x, drop.land.y + 0.4 * t, drop.land.z)
        if (t >= 1) removeDrop(id)
      }
    }
  }, undefined, 'pandora-part-drops')
}
