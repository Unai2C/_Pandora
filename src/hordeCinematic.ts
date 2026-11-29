import { engine, Transform } from '@dcl/sdk/ecs'
import { Vector3 } from '@dcl/sdk/math'
import { CinematicKey, cinematicBlocker, playCinematic } from './cinematicDirector'
import { getEnemies, getHorde, getPlayer } from './gameState'
import { PORTAL } from './shared/props'

// When a horde lands, the explorers who face it see it arrive: the camera flies to the portal, pushes in on the arch as the
// first Zeno grows out of it and holds while the rest step out, then hands back before any of them can act (the server keeps
// each Zeno still until it is fully out). Played once per horde, only at its landing, and only when no other sequence runs.
export const HORDE_CINEMATIC = {
  arrive: 1.8,                                    // seconds to reach the wide shot of the portal
  push: 3.2,                                      // the push-in ends as the first Zeno is half out
  wide: { ahead: 16, side: 5, up: 5 },            // metres from the portal along its front, to its right, up
  close: { ahead: 8, side: 3.2, up: 2.4 },        // beside the Zeno's path to the tree, so they march past the lens
  hold: { ahead: 6.5, side: 4.2, up: 2 },
  afterLast: .9,                                  // seconds the shot stays on after the last Zeno is out
  shortest: 4.5, longest: 10,                     // bounds for the whole sequence
  cutBeyond: 45,                                  // a camera farther than this from the portal gets there through a dip to black
  freshMs: 1500                                   // the first Zeno must be at least this far from being fully out, or the landing is old news
}

type Point = { x: number; y: number; z: number; yaw: number }
const around = (portal: Point, offset: { ahead: number; side: number; up: number }) => {
  const r = portal.yaw * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r)
  return Vector3.create(portal.x + fx * offset.ahead + fz * offset.side, portal.y + offset.up, portal.z + fz * offset.ahead - fx * offset.side)
}
const emerging = (now: number) => (getEnemies() as (ReturnType<typeof getEnemies>[number] & { appearUntil?: number })[]).filter(enemy => enemy.id.startsWith('zeno-') && !enemy.id.startsWith('zeno-practice-') && (enemy.appearUntil ?? 0) > now)

export function playHordeCinematic(portal: Point, now = Date.now()) {
  if (cinematicBlocker()) return false
  const c = HORDE_CINEMATIC, last = Math.max(now, ...emerging(now).map(enemy => enemy.appearUntil ?? now))
  const end = Math.max(c.shortest, Math.min(c.longest, (last - now) / 1000 + c.afterLast))
  const r = portal.yaw * Math.PI / 180, fx = Math.sin(r), fz = Math.cos(r)
  const arch = Vector3.create(portal.x, portal.y + PORTAL.scale, portal.z), exit = Vector3.create(portal.x + fx * PORTAL.front, portal.y + 1.8, portal.z + fz * PORTAL.front)
  const native = Transform.get(engine.CameraEntity).position
  const far = Vector3.distance(Vector3.create(native.x, native.y, native.z), arch) > c.cutBeyond
  return playCinematic(() => {
    const keys: CinematicKey[] = [
      { t: c.arrive, position: around(portal, c.wide), focus: arch, ease: far ? 'linear' : 'inOut', cut: far },
      { t: c.push, position: around(portal, c.close), focus: exit, ease: 'inOut' },
      { t: end, position: around(portal, c.hold), focus: Vector3.create(exit.x + fx * .6, exit.y - .2, exit.z + fz * .6), ease: 'out' }
    ]
    return { id: 'horde', title: 'THE ZENO HAVE LANDED', caption: 'Defend the tree of Novaterra!', keys }
  })
}

// Watches for the moment a horde goes active. The enemy list may arrive a frame after the horde state, so the landing waits
// for its Zeno for up to a second.
export function setupHordeCinematic() {
  let previous = 'idle', waiting = 0
  engine.addSystem(dt => {
    const horde = getHorde(), player = getPlayer(), now = Date.now()
    const facing = player.tutorialStage >= 6 && !player.training
    if (horde.phase === 'active' && previous !== 'active' && facing) waiting = 1
    previous = horde.phase
    if (waiting <= 0) return
    waiting -= Math.max(0, dt)
    if (horde.phase !== 'active' || !horde.portal) { waiting = 0; return }
    const first = Math.min(...emerging(now).map(enemy => enemy.appearUntil ?? 0))
    if (!Number.isFinite(first)) return
    waiting = 0
    if (first - now >= HORDE_CINEMATIC.freshMs) playHordeCinematic(horde.portal, now)
  }, undefined, 'pandora-horde-cinematic')
}
