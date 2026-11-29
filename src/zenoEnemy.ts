import { Animator, Billboard, BillboardMode, ColliderLayer, engine, Entity, GltfContainer, InputAction, Material, MeshRenderer, pointerEventsSystem, Transform } from '@dcl/sdk/ecs'
import { Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { playActionSound, setHordeMusic } from './audio'
import { attackEnemy, EnemyProgress, getEnemies, getHorde, getPlayer } from './gameState'
import { spawnImpact } from './impactEffects'
import { playerAttackRange } from './shared/testEnemy'
import { WARLORD, ZENO, ZenoRole } from './shared/horde'
import { hideWarning, showWarning } from './zenoWarnings'
import { PORTAL } from './shared/props'

// Renders the Zeno of the current horde. A fixed pool per role (5 soldiers, 3 shooters, 2 brutes and the Warlord)
// keeps every model loaded from the start, so a horde never waits for a download when it lands.
const POOL: Record<ZenoRole, number> = { soldier: 5, shooter: 3, brute: 2, warlord: 1 }
const CLIPS = ['Idle', 'Walk', 'Attack', 'Hit', 'Die']
const BOSS_CLIPS: string[] = [WARLORD.slam.clip, WARLORD.blast.clip]
const ROLE_BY_NAME = new Map(Object.values(ZENO).map(def => [def.name, def.role]))
const hidden = () => Vector3.create(0, -10, 0)
interface Slot { role: ZenoRole; model: Entity; bar: Entity; id: string; clip: string; lock: number; lastHealth: number; lastAttack: number; shown: boolean }
const slots: Slot[] = []

function play(slot: Slot, clip: string, lock = 0) {
  if (slot.clip === clip) return
  slot.clip = clip; slot.lock = lock
  Animator.playSingleAnimation(slot.model, clip, true)
}
function release(slot: Slot) {
  hideWarning(slot.id)
  slot.id = ''; slot.clip = ''; slot.lock = 0; slot.shown = false
  Transform.getMutable(slot.model).scale = Vector3.Zero()
  Transform.getMutable(slot.bar).scale = Vector3.Zero()
}

// The pool is built on demand: from the warning that precedes a horde (20 s) or when Zeno are already in the world, so a session
// that never meets a horde never downloads or instantiates the three models.
let created = false
function createSlots() {
  created = true
  for (const role of Object.keys(POOL) as ZenoRole[]) for (let i = 0; i < POOL[role]; i++) {
    const def = ZENO[role], model = engine.addEntity(), bar = engine.addEntity()
    Transform.create(model, { position: hidden(), scale: Vector3.Zero() })
    GltfContainer.create(model, { src: def.model, visibleMeshesCollisionMask: ColliderLayer.CL_POINTER, invisibleMeshesCollisionMask: 0 })
    Animator.create(model, { states: [...CLIPS, ...(role === 'warlord' ? BOSS_CLIPS : [])].map(clip => ({ clip, playing: false, loop: clip === 'Idle' || clip === 'Walk', shouldReset: false, speed: 1, weight: 1 })) })
    Transform.create(bar, { position: hidden(), scale: Vector3.Zero() })
    MeshRenderer.setBox(bar)
    Billboard.create(bar, { billboardMode: BillboardMode.BM_ALL })
    Material.setPbrMaterial(bar, { albedoColor: Color4.create(0.85, 0.15, 0.2, 1), emissiveColor: { r: 0.85, g: 0.15, b: 0.2 }, emissiveIntensity: 1 })
    const slot: Slot = { role, model, bar, id: '', clip: '', lock: 0, lastHealth: 0, lastAttack: 0, shown: false }
    pointerEventsSystem.onPointerDown({ entity: model, opts: { button: InputAction.IA_POINTER, hoverText: `Attack ${def.name}`, maxDistance: 20, maxPlayerDistance: Math.hypot(role === 'warlord' ? WARLORD.reach : playerAttackRange(def.name), 5) } }, () => { if (slot.id) attackEnemy(slot.id) })
    slots.push(slot)
  }
}

export function setupZenoEnemies() {
  engine.addSystem(dt => {
    // The battle music plays for as long as the horde is on the field, for those who face it.
    setHordeMusic(getPlayer().tutorialStage >= 6 && getHorde().phase === 'active')
    // An explorer still in the tutorial plays apart from the hordes: no Zeno are shown to them.
    if (getPlayer().tutorialStage < 6) { for (const slot of slots) if (slot.id) release(slot); return }
    if (!created) {
      if (getHorde().phase === 'idle' && !getEnemies().some(enemy => enemy.id.startsWith('zeno-'))) return
      createSlots()
    }
    const zeno = getEnemies().filter(enemy => enemy.id.startsWith('zeno-')) as (EnemyProgress & { appearUntil?: number })[]
    const present = new Set(zeno.map(enemy => enemy.id))
    for (const slot of slots) if (slot.id && !present.has(slot.id)) release(slot)
    const seconds = Math.max(0, Math.min(dt, 0.1)), now = Date.now()
    for (const enemy of zeno) {
      const role = ROLE_BY_NAME.get(enemy.name)
      if (!role) continue
      let slot = slots.find(s => s.id === enemy.id)
      if (!slot) {
        slot = slots.find(s => s.role === role && !s.id)
        if (!slot) continue
        slot.id = enemy.id; slot.lastHealth = enemy.health; slot.lastAttack = 0; slot.shown = true
        Transform.getMutable(slot.model).position = Vector3.create(enemy.position.x, enemy.position.y, enemy.position.z)
        play(slot, 'Idle')
      }
      const def = ZENO[role], transform = Transform.getMutable(slot.model), alive = enemy.health > 0
      slot.lock = Math.max(0, slot.lock - seconds)
      const dx = enemy.position.x - transform.position.x, dz = enemy.position.z - transform.position.z, moving = Math.hypot(dx, dz) > 0.02
      transform.position = Vector3.create(transform.position.x + dx * Math.min(1, seconds * 12), enemy.position.y, transform.position.z + dz * Math.min(1, seconds * 12))
      // It waits its turn unseen behind the portal, then grows as it steps out while the server holds it still.
      const left = enemy.appearUntil ? enemy.appearUntil - now : 0
      const rise = left > PORTAL.emergeMs ? 0 : left > 0 ? Math.max(0.05, 1 - left / PORTAL.emergeMs) : 1
      transform.scale = Vector3.create(def.scale * rise, def.scale * rise, def.scale * rise)
      const telegraph = enemy.telegraph
      if (alive && telegraph && telegraph.endsAt !== slot.lastAttack) {
        slot.lastAttack = telegraph.endsAt
        const aimX = telegraph.x ?? transform.position.x, aimZ = telegraph.z ?? transform.position.z
        transform.rotation = Quaternion.fromEulerDegrees(0, Math.atan2(aimX - transform.position.x, aimZ - transform.position.z) * 180 / Math.PI, 0)
        const special = telegraph.kind ? WARLORD[telegraph.kind] : undefined
        if (special) showWarning(enemy.id, aimX, enemy.position.y, aimZ, special.radius, Math.max(0, telegraph.endsAt - now))
        // A repeated clip restarts: the Warlord and the others swing again on every new warning.
        slot.clip = ''
        play(slot, special ? special.clip : 'Attack', special ? special.telegraphMs / 1000 + 0.7 : 0.9)
        const player = Transform.getOrNull(engine.PlayerEntity)?.position
        if (player && Math.hypot(player.x - transform.position.x, player.z - transform.position.z) < 25) playActionSound(def.combatStyle === 'ranged' ? 'agentRanged' : 'agentMelee')
        if (def.combatStyle === 'ranged') spawnImpact('hit', Math.max(0, telegraph.endsAt - now), () => ({ x: aimX, y: enemy.position.y + 1.1, z: aimZ }))
      // A hit never interrupts an announced area attack.
      } else if (alive && enemy.health < slot.lastHealth && !BOSS_CLIPS.includes(slot.clip)) play(slot, 'Hit', 0.4)
      else if (!alive) { hideWarning(enemy.id); play(slot, 'Die') }
      else if (slot.lock <= 0) {
        play(slot, moving ? 'Walk' : 'Idle')
        // Slower marchers take slower steps, so their feet do not slide.
        if (moving) Animator.getMutable(slot.model).states.forEach(state => { if (state.clip === 'Walk') state.speed = Math.max(0.45, def.speed / 2.4) })
        if (moving) transform.rotation = Quaternion.fromEulerDegrees(0, Math.atan2(dx, dz) * 180 / Math.PI, 0)
      }
      if (slot.lock <= 0 && (slot.clip === 'Attack' || BOSS_CLIPS.includes(slot.clip))) slot.clip = ''
      slot.lastHealth = enemy.health
      Transform.getMutable(slot.bar).position = Vector3.create(transform.position.x, transform.position.y + def.bodyTop + 0.35, transform.position.z)
      Transform.getMutable(slot.bar).scale = alive && rise === 1 ? Vector3.create((role === 'warlord' ? 3 : 1.4) * enemy.health / enemy.maxHealth, role === 'warlord' ? 0.18 : 0.1, 0.06) : Vector3.Zero()
    }
  }, undefined, 'pandora-zeno-enemies')
}
