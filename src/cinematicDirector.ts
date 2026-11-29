import { engine, Entity, InputAction, inputSystem, InputModifier, MainCamera, PointerEventType, Transform, VirtualCamera } from '@dcl/sdk/ecs'
import { Quaternion, Vector3 } from '@dcl/sdk/math'
import { isCinematicLocked, setCinematicLocked } from './cinematicLock'
import { isIntroActive } from './tutorial'
import { isPlayerDown } from './playerDeath'
import { isResourceAvailable } from './gameState'
import { groundHeight, groundKind } from './shared/terrainGrid'
import { WORLD_RESOURCES } from './shared/worldLayout'
import { SCENE_LIMITS } from './shared/sceneBoundary'

// A keyframed camera for authored sequences. Each key sets a time, a camera position and either a point to look at or a
// rotation; positions and focus points may be functions, which follow a moving subject until their key's time and then
// hold the value they had. Between keys the path is a time-aware Hermite spline (velocity carries through a key), each
// segment eased by the key it arrives at; a `cut` key dips to black and jumps instead. The camera never goes under the
// ground or into a tree or rock, and turns with a little damping, so it never snaps round.
// The SDK's VirtualCamera has no field of view (only a transition and lookAtEntity), so every effect here is a real
// camera move. Only the local player's camera and controls change: other explorers see nothing of it.
export type CinematicPoint = Vector3 | (() => Vector3)
export type CinematicEase = 'linear' | 'in' | 'out' | 'inOut'
export interface CinematicKey { t: number; position: CinematicPoint; focus?: CinematicPoint; rotation?: Quaternion; ease?: CinematicEase; cut?: boolean; event?: () => void }
export interface CinematicDefinition { id: string; title: string; caption: string; keys: CinematicKey[]; onEnd?: () => void }
export const DIRECTOR = {
  clearance: 1.1,      // metres kept above the ground
  turnRate: 9,         // how quickly the view turns to its target (1/s): higher is stiffer
  maxTurn: 180,        // the fastest the view may turn, degrees per second
  steepest: 75,        // degrees below (or above) the horizon the view may tilt, so it never turns over looking straight down
  liftRate: 5,         // how quickly the camera leaves a tree or rock in its way (1/s)
  floorRise: 10,       // how quickly the floor under the camera follows a rise of the ground, and a fall (1/s)
  floorFall: 3,
  fadeOut: .45,        // closing dip to black at the end or on Skip, in seconds
  fadeIn: .55,         // and the opening back onto the explorer's own camera
  letterbox: .6        // seconds the black bars take to slide in
} as const

type Phase = 'idle' | 'playing' | 'closing' | 'opening'
let phase: Phase = 'idle', timer = 0, clock = 0, camera: Entity | undefined, film: CinematicDefinition | undefined
let frozen: (Vector3 | undefined)[] = [], frozenFocus: (Vector3 | undefined)[] = [], fired = 0, lift = Vector3.Zero(), rotation = Quaternion.Identity(), closingFrom = 0, shown = 0, floor = -Infinity

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const EASE: Record<CinematicEase, (u: number) => number> = { linear: u => u, in: u => u * u, out: u => 1 - (1 - u) * (1 - u), inOut: u => u * u * (3 - 2 * u) }
const resolve = (point: CinematicPoint) => { const p = typeof point === 'function' ? point() : point; return Vector3.create(p.x, p.y, p.z) }
// A key given by rotation looks at a point eight metres ahead of it, so all keys blend through the same focus spline.
const focusOf = (key: CinematicKey, position: Vector3) => key.focus !== undefined ? resolve(key.focus) : Vector3.add(position, Vector3.scale(Vector3.rotate(Vector3.Forward(), key.rotation ?? Quaternion.Identity()), 8))
function hermite(p0: number, p1: number, p2: number, p3: number, t0: number, t1: number, t2: number, t3: number, u: number) {
  const span = t2 - t1, m1 = t2 > t0 ? (p2 - p0) / (t2 - t0) * span : 0, m2 = t3 > t1 ? (p3 - p1) / (t3 - t1) * span : 0
  const u2 = u * u, u3 = u2 * u
  return (2 * u3 - 3 * u2 + 1) * p1 + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2 + (u3 - u2) * m2
}
const spline = (a: Vector3, b: Vector3, c: Vector3, d: Vector3, t: number[], u: number) =>
  Vector3.create(hermite(a.x, b.x, c.x, d.x, t[0], t[1], t[2], t[3], u), hermite(a.y, b.y, c.y, d.y, t[0], t[1], t[2], t[3], u), hermite(a.z, b.z, c.z, d.z, t[0], t[1], t[2], t[3], u))
// A smooth profile through [time, value] pairs that starts and ends at rest: for distances, heights and angles of a shot.
export function profile(points: [number, number][], t: number) {
  if (t <= points[0][0]) return points[0][1]
  const last = points.length - 1
  if (t >= points[last][0]) return points[last][1]
  let i = 0
  while (t > points[i + 1][0]) i++
  const span = points[i + 1][0] - points[i][0], u = (t - points[i][0]) / span, u2 = u * u, u3 = u2 * u
  const slope = (j: number) => j <= 0 || j >= last ? 0 : (points[j + 1][1] - points[j - 1][1]) / (points[j + 1][0] - points[j - 1][0]) * span
  return (2 * u3 - 3 * u2 + 1) * points[i][1] + (u3 - 2 * u2 + u) * slope(i) + (-2 * u3 + 3 * u2) * points[i + 1][1] + (u3 - u2) * slope(i + 1)
}
// Something solid between two points: the ground, or the trunk and crown of a tree or rock still standing.
export function sightBlocked(from: Vector3, to: Vector3) {
  const length = Vector3.distance(from, to)
  for (let d = 0; d < length - .6; d += .3) {
    const k = d / length, x = from.x + (to.x - from.x) * k, y = from.y + (to.y - from.y) * k, z = from.z + (to.z - from.z) * k
    if (groundKind(x, z) !== 3 && y < groundHeight(x, z) + .3) return true
    if (Vector3.length(obstacleEscape(x, y, z)) > 0) return true
  }
  return false
}
// The shortest move that takes a camera at this point out of a tree, rock or bush (zero when clear). A trunk is left
// sideways; a crown upwards, or downwards when the camera is nearer its underside; a rock or bush upwards. Below a crown
// the camera may pass, as a person would.
export function obstacleEscape(x: number, y: number, z: number) {
  for (const r of WORLD_RESOURCES) {
    if (!r.visualBounds || !isResourceAvailable(r.id)) continue
    const b = r.visualBounds, cx = r.position.x + (b.min.x + b.max.x) / 2, cz = r.position.z + (b.min.z + b.max.z) / 2
    const away = Math.hypot(x - cx, z - cz), top = r.position.y + b.max.y, bottom = r.position.y + b.min.y
    if (y >= top + .4 || y <= bottom) continue
    const trunk = Math.max(r.collider.x, r.collider.z) / 2 + .3, crown = r.kind === 'wood' ? r.position.y + b.max.y * .45 : bottom
    if (r.kind === 'wood' && away < trunk && y <= crown) { const out = (trunk - away) / Math.max(away, .01); return Vector3.create((x - cx) * out, 0, (z - cz) * out) }
    if (away >= Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * .42 || y <= crown) continue
    return Vector3.create(0, r.kind === 'wood' && y - crown < top + .4 - y ? crown - y : top + .4 - y, 0)
  }
  return Vector3.Zero()
}
// The ground with its surroundings within a couple of metres, so a step in the terrain becomes a ramp for the camera.
function groundFloor(x: number, z: number) {
  let floor = -Infinity
  for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) if (groundKind(x + dx, z + dz) !== 3) floor = Math.max(floor, groundHeight(x + dx, z + dz))
  return floor + DIRECTOR.clearance
}

export function isCinematicPlaying() { return phase !== 'idle' }
export function getCinematicOverlay() {
  const playing = phase === 'playing' || phase === 'closing'
  const bars = playing ? clamp01(clock / DIRECTOR.letterbox) : 0
  const end = film ? film.keys[film.keys.length - 1].t : 1
  const caption = playing ? clamp01((clock - .8) / .8) * clamp01((end - .6 - clock) / .8) : 0
  const fade = phase === 'closing' ? Math.max(closingFrom, EASE.inOut(clamp01(timer / DIRECTOR.fadeOut))) : phase === 'opening' ? 1 - EASE.inOut(clamp01(timer / DIRECTOR.fadeIn)) : phase === 'playing' ? cutFade() : 0
  return { active: playing, id: film?.id ?? '', title: film?.title ?? '', caption: film?.caption ?? '', bars, captionAlpha: caption, fade, canSkip: phase === 'playing' }
}
// Why a sequence cannot start now, or '' when it can.
export function cinematicBlocker() {
  if (phase !== 'idle') return 'A cinematic is already playing.'
  if (isIntroActive()) return 'Cinematics are not available during the intro.'
  if (isPlayerDown()) return 'Cinematics are not available while you are down.'
  if (isCinematicLocked()) return 'Another cinematic is playing.'
  if (!Transform.getOrNull(engine.CameraEntity) || !Transform.getOrNull(engine.PlayerEntity)) return 'The camera is not ready yet.'
  return ''
}
// Starts the sequence from the explorer's current view. The first key, at t 0, is the camera as it is now.
export function playCinematic(make: (start: { position: Vector3; rotation: Quaternion }) => CinematicDefinition) {
  if (cinematicBlocker()) return false
  const native = Transform.get(engine.CameraEntity), start = { position: Vector3.create(native.position.x, native.position.y, native.position.z), rotation: Quaternion.create(native.rotation.x, native.rotation.y, native.rotation.z, native.rotation.w) }
  film = make(start)
  film.keys = [{ t: 0, position: start.position, rotation: start.rotation }, ...film.keys.filter(key => key.t > 0)]
  frozen = []; frozenFocus = []; fired = 0; lift = Vector3.Zero(); rotation = start.rotation; clock = 0; timer = 0; closingFrom = 0; shown = 0; floor = -Infinity
  camera = engine.addEntity()
  Transform.create(camera, { position: start.position, rotation: start.rotation })
  VirtualCamera.create(camera, { defaultTransition: { transitionMode: { $case: 'time', time: .2 } } })
  MainCamera.createOrReplace(engine.CameraEntity, { virtualCameraEntity: camera })
  InputModifier.createOrReplace(engine.PlayerEntity, { mode: InputModifier.Mode.Standard({ disableAll: true }) })
  setCinematicLocked(true)
  phase = 'playing'
  return true
}
export function skipCinematic() { if (phase === 'playing') { closingFrom = cutFade(); phase = 'closing'; timer = 0 } }

// The camera goes back to the explorer. Controls come back unless the intro or a defeat has taken them over (a Reset or a
// Zeno hit during the sequence); the main camera is only cleared while it is still this one.
function release(restoreInput: boolean) {
  if (camera !== undefined) {
    if (MainCamera.getOrNull(engine.CameraEntity)?.virtualCameraEntity === camera) MainCamera.createOrReplace(engine.CameraEntity, {})
    engine.removeEntity(camera)
  }
  camera = undefined
  if (restoreInput) InputModifier.deleteFrom(engine.PlayerEntity)
  setCinematicLocked(false)
  const done = film?.onEnd
  film = undefined
  done?.()
}

function segmentAt(t: number) {
  const keys = film!.keys
  let i = 0
  while (i < keys.length - 2 && t >= keys[i + 1].t) i++
  return i
}
function cutFade() {
  if (!film || phase !== 'playing') return 0
  const i = segmentAt(clock), next = film.keys[i + 1]
  if (!next?.cut) return 0
  const u = clamp01((clock - film.keys[i].t) / (next.t - film.keys[i].t))
  return clamp01(1.7 * (1 - Math.abs(2 * u - 1)))
}
const point = (i: number) => frozen[i] ?? resolve(film!.keys[i].position)
const focus = (i: number) => frozenFocus[i] ?? focusOf(film!.keys[i], point(i))
function pose(t: number) {
  const keys = film!.keys, i = segmentAt(t), a = keys[i], b = keys[i + 1]
  const u = EASE[b.ease ?? 'linear'](clamp01((t - a.t) / (b.t - a.t)))
  if (b.cut) { const side = u < .5 ? i : i + 1; return { position: point(side), focus: focus(side), key: side } }
  // A cut on either side is not a neighbour: the spline leaves or arrives as if the cut were not there.
  const before = i > 0 && !a.cut ? i - 1 : i, after = i + 2 < keys.length && !keys[i + 2].cut ? i + 2 : i + 1
  const times = [keys[before].t, a.t, b.t, keys[after].t]
  if (before === i) times[0] = a.t - (b.t - a.t)
  if (after === i + 1) times[3] = b.t + (b.t - a.t)
  const p0 = before === i ? Vector3.subtract(Vector3.scale(point(i), 2), point(i + 1)) : point(before), p3 = after === i + 1 ? Vector3.subtract(Vector3.scale(point(i + 1), 2), point(i)) : point(after)
  const f0 = before === i ? Vector3.subtract(Vector3.scale(focus(i), 2), focus(i + 1)) : focus(before), f3 = after === i + 1 ? Vector3.subtract(Vector3.scale(focus(i + 1), 2), focus(i)) : focus(after)
  return { position: spline(p0, point(i), point(i + 1), p3, times, u), focus: spline(f0, focus(i), focus(i + 1), f3, times, u), key: i }
}

export function setupCinematicDirector() {
  engine.addSystem(dt => {
    if (phase === 'idle') return
    const seconds = Math.max(0, Math.min(dt, .1))
    timer += seconds
    if (phase === 'opening') { if (timer >= DIRECTOR.fadeIn) { phase = 'idle'; timer = 0 } return }
    // A Reset (the intro starts again) or a defeat takes the camera and controls back at once.
    if (isIntroActive() || isPlayerDown()) { release(false); phase = 'idle'; timer = 0; return }
    if (phase === 'closing') { if (timer >= DIRECTOR.fadeOut) { release(true); phase = 'opening'; timer = 0 } return }
    const keys = film!.keys, end = keys[keys.length - 1].t
    clock = Math.min(end, clock + seconds)
    while (fired < keys.length && keys[fired].t <= clock) {
      const key = keys[fired]
      frozen[fired] = resolve(key.position); frozenFocus[fired] = focusOf(key, frozen[fired]!)
      key.event?.(); fired++
    }
    const shot = pose(clock), position = Vector3.clone(shot.position)
    // Kept inside the scene and above the ground; a tree or rock in the way is left gradually, and the ground's rises are
    // met as ramps (never less than a hand's breadth over the ground itself).
    position.x = Math.max(SCENE_LIMITS.minX, Math.min(SCENE_LIMITS.maxX, position.x)); position.z = Math.max(SCENE_LIMITS.minZ, Math.min(SCENE_LIMITS.maxZ, position.z))
    lift = Vector3.lerp(lift, obstacleEscape(position.x, position.y, position.z), Math.min(1, seconds * DIRECTOR.liftRate))
    position.x += lift.x; position.y += lift.y; position.z += lift.z
    const below = groundFloor(position.x, position.z)
    floor = floor === -Infinity ? below : floor + (below - floor) * Math.min(1, seconds * (below > floor ? DIRECTOR.floorRise : DIRECTOR.floorFall))
    if (below > -Infinity) position.y = Math.max(position.y, floor, groundHeight(position.x, position.z) + .4)
    const aim = Vector3.subtract(shot.focus, position), flat = Math.hypot(aim.x, aim.z), least = Math.abs(aim.y) / Math.tan(DIRECTOR.steepest * Math.PI / 180)
    if (flat < least) {
      // Too steep: keep the heading (the subject's, or the current one right above it) and tilt no further.
      const ahead = Vector3.rotate(Vector3.Forward(), rotation), side = flat > least * .25 ? { x: aim.x / flat, z: aim.z / flat } : { x: ahead.x / (Math.hypot(ahead.x, ahead.z) || 1), z: ahead.z / (Math.hypot(ahead.x, ahead.z) || 1) }
      aim.x = side.x * least; aim.z = side.z * least
    }
    if (Vector3.length(aim) > .01) {
      const target = Quaternion.lookRotation(aim)
      // Behind the black of a cut the view jumps to its new subject; everywhere else it turns smoothly.
      const cut = shot.key !== shown && film!.keys[shot.key].cut
      if (cut) rotation = target
      else { const eased = Quaternion.slerp(rotation, target, 1 - Math.exp(-seconds * DIRECTOR.turnRate)); rotation = Quaternion.rotateTowards(rotation, eased, DIRECTOR.maxTurn * seconds) }
    }
    shown = Math.max(shown, shot.key)
    const transform = Transform.getMutable(camera!)
    transform.position = position; transform.rotation = rotation
    if (clock >= end) { closingFrom = 0; phase = 'closing'; timer = 0 }
    else if (inputSystem.isTriggered(InputAction.IA_PRIMARY, PointerEventType.PET_DOWN)) skipCinematic()
  }, undefined, 'pandora-cinematic-director')
}
