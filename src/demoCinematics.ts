import { engine, Transform } from '@dcl/sdk/ecs'
import { Quaternion, Vector3 } from '@dcl/sdk/math'
import { CinematicKey, cinematicBlocker, playCinematic, profile, sightBlocked } from './cinematicDirector'
import { getAmbientBirds } from './ambientLife'
import { BirdLoop, birdLapLeft, birdLoopPhase, launchBirdLoop } from './birdLoop'
import { showLocalMessage } from './gameState'
import { HEALING_TREE } from './shared/recovery'
import { SCENE_LIMITS } from './shared/sceneBoundary'

// Two demonstration sequences for TEST MODE, outside the normal progression: one rides with a real bird of the scene and
// rises over Novaterra, the other starts on the explorer and dollies out to the whole world. Every timing, distance and
// angle is here. Times are seconds from the press of the button.
export const DEMO_CINEMATICS = {
  heart: { x: HEALING_TREE.x, y: 5, z: HEALING_TREE.z },   // what both panoramas frame: the central tree
  birds: {
    duration: 7, closeAt: 1, followUntil: 3, revealAt: 6, followStep: .5,
    close: { ahead: .9, side: -1.9, up: .4 },             // beside it, a little ahead: metres along the bird's heading, to its right, up
    follow: { ahead: -2.6, side: -2.6, up: 1.1 },         // a little behind and outside its turn (it turns right)
    cutBeyond: 28,                                        // a bird farther than this from the camera, or more than
    cutOutside: 70,                                       // this many degrees off the current view, is reached through a dip to black
    rise: { at: 4.5, height: 20, toward: .35 },           // the middle of the ascent: height, and how far it has gone toward the panorama
    panorama: { distance: 40, height: 46, drift: 5 },     // from the tree, on the bird's side; degrees it drifts round in the last second
    minLap: 3.6                                           // a flying bird is filmed only with this much of its lap left
  },
  zoomOut: {
    duration: 8, closeAt: 1, sample: .25,
    angles: [40, -40, 70, -70, 120, -120, 0, 180],        // where the close shot may stand, degrees from the avatar's front, preferred first
    distance: [[1, 2.6], [3, 8], [6, 32], [8, 56]] as [number, number][], // from the avatar, over time
    height: [[1, .35], [3, 2.4], [6, 18], [8, 40]] as [number, number][],  // above the avatar's chest
    orbit: { from: 2.5, degrees: 55 },                     // the slow turn round the avatar while it pulls away
    focus: { from: 3, toHeart: .55 }                      // after 3 s the view drifts this far from the avatar toward the tree
  }
}

const heart = () => Vector3.create(DEMO_CINEMATICS.heart.x, DEMO_CINEMATICS.heart.y, DEMO_CINEMATICS.heart.z)
const mix = (a: Vector3, b: Vector3, t: number) => Vector3.lerp(a, b, t)
const heading = (degrees: number) => { const r = degrees * Math.PI / 180; return Vector3.create(Math.sin(r), 0, Math.cos(r)) }
const headingOf = (q: Quaternion) => { const f = Vector3.rotate(Vector3.Forward(), q); return Math.atan2(f.x, f.z) * 180 / Math.PI }
// How far one can go from `from` along a heading before leaving the scene (with a margin).
function room(from: Vector3, degrees: number, margin = 4) {
  const d = heading(degrees), limits = [SCENE_LIMITS.minX + margin, SCENE_LIMITS.maxX - margin, SCENE_LIMITS.minZ + margin, SCENE_LIMITS.maxZ - margin]
  let best = Infinity
  if (d.x > 1e-3) best = Math.min(best, (limits[1] - from.x) / d.x); else if (d.x < -1e-3) best = Math.min(best, (limits[0] - from.x) / d.x)
  if (d.z > 1e-3) best = Math.min(best, (limits[3] - from.z) / d.z); else if (d.z < -1e-3) best = Math.min(best, (limits[2] - from.z) / d.z)
  return Math.max(0, best)
}
function block(reason: string) { showLocalMessage(reason); return false }

// ---- BIRDS: close on a bird, ride with it, rise and turn down onto the city ------------------------------------------
// A bird offset in its own frame: along its heading, to its right, up.
function aroundBird(bird: BirdLoop, offset: { ahead: number; side: number; up: number }) {
  return () => {
    const t = Transform.get(bird.entity), f = Vector3.rotate(Vector3.Forward(), t.rotation), length = Math.hypot(f.x, f.z) || 1
    const fx = f.x / length, fz = f.z / length
    return Vector3.create(t.position.x + fx * offset.ahead + fz * offset.side, t.position.y + offset.up, t.position.z + fz * offset.ahead - fx * offset.side)
  }
}
const birdBody = (bird: BirdLoop) => () => Vector3.add(Transform.get(bird.entity).position, Vector3.create(0, .2, 0))
// A bird in the air with enough of its lap left, else a perched one that is sent up as the sequence starts; the nearest wins.
function chooseBird(from: Vector3) {
  const birds = getAmbientBirds(), away = (bird: BirdLoop) => Vector3.distance(Transform.get(bird.entity).position, from)
  const nearest = (list: BirdLoop[]) => list.sort((a, b) => away(a) - away(b))[0]
  return nearest(birds.filter(bird => birdLapLeft(bird) >= DEMO_CINEMATICS.birds.minLap)) ?? nearest(birds.filter(bird => birdLoopPhase(bird) === 'perch')) ?? nearest([...birds])
}
export function playBirdsCinematic() {
  const blocker = cinematicBlocker()
  if (blocker) return block(blocker)
  const native = Transform.get(engine.CameraEntity).position, bird = chooseBird(Vector3.create(native.x, native.y, native.z))
  if (!bird) return block('The birds of Novaterra have not arrived yet. Try again in a moment.')
  const c = DEMO_CINEMATICS.birds, center = heart(), spot = bird.spot
  // The panorama stands on the bird's side of the tree, looking back over the city.
  const side = Math.atan2(spot.x - center.x, spot.z - center.z) * 180 / Math.PI
  const panorama = (degrees: number, extra = 0) => { const distance = Math.min(c.panorama.distance, room(center, degrees)); return Vector3.add(Vector3.add(center, Vector3.scale(heading(degrees), distance)), Vector3.create(0, c.panorama.height - center.y + extra, 0)) }
  const final = panorama(side), above = Vector3.create(spot.x, spot.y + 4, spot.z)
  const rise = mix(above, final, c.rise.toward); rise.y = c.rise.height
  const toBird = Vector3.subtract(Transform.get(bird.entity).position, native), view = Vector3.rotate(Vector3.Forward(), Transform.get(engine.CameraEntity).rotation)
  const far = Vector3.length(toBird) > c.cutBeyond || Vector3.dot(Vector3.normalize(toBird), view) < Math.cos(c.cutOutside * Math.PI / 180)
  const started = playCinematic(() => {
    const keys: CinematicKey[] = [{ t: c.closeAt, position: aroundBird(bird, c.close), focus: birdBody(bird), ease: far ? 'linear' : 'inOut', cut: far }]
    // The camera slides from beside the bird to behind it over the whole follow, so the view never swings round fast.
    for (let t = c.closeAt + c.followStep; t <= c.followUntil + 1e-6; t += c.followStep) {
      const u = (t - c.closeAt) / (c.followUntil - c.closeAt), k = u * u * (3 - 2 * u), offset = { ahead: c.close.ahead + (c.follow.ahead - c.close.ahead) * k, side: c.close.side + (c.follow.side - c.close.side) * k, up: c.close.up + (c.follow.up - c.close.up) * k }
      keys.push({ t, position: aroundBird(bird, offset), focus: birdBody(bird) })
    }
    keys.push({ t: c.rise.at, position: rise, focus: mix(above, center, .5) })
    keys.push({ t: c.revealAt, position: final, focus: center, ease: 'out' })
    keys.push({ t: c.duration, position: panorama(side + c.panorama.drift, 2), focus: center })
    return { id: 'birds', title: 'NOVATERRA FROM THE SKY', caption: 'Where the birds fly, the whole world opens up.', keys }
  })
  if (started) launchBirdLoop(bird)
  return started
}

// ---- PLAYER ZOOM OUT: the explorer first, then the world around them --------------------------------------------------
export function playZoomOutCinematic() {
  const blocker = cinematicBlocker()
  if (blocker) return block(blocker)
  const c = DEMO_CINEMATICS.zoomOut, player = Transform.get(engine.PlayerEntity), native = Transform.get(engine.CameraEntity)
  const chest = Vector3.create(player.position.x, player.position.y, player.position.z), face = headingOf(player.rotation), center = heart()
  const end = c.distance[c.distance.length - 1][1], look = Vector3.add(chest, Vector3.create(0, .15, 0))
  const at = (degrees: number, distance: number, height: number) => Vector3.add(Vector3.add(chest, Vector3.scale(heading(degrees), distance)), Vector3.create(0, height, 0))
  // From the explorer's own view the camera swings the short way round the avatar to the close shot, never through it.
  const from = Vector3.create(native.position.x - chest.x, native.position.y - chest.y, native.position.z - chest.z), fromDistance = Math.hypot(from.x, from.z)
  const fromAngle = fromDistance > .5 ? Math.atan2(from.x, from.z) * 180 / Math.PI : face + 180
  const swingTo = (start: number) => ((start - fromAngle) % 360 + 540) % 360 - 180
  const swingAt = (swing: number, u: number) => { const e = u * u * (3 - 2 * u); return at(fromAngle + swing * e, fromDistance + (c.distance[0][1] - fromDistance) * e, from.y + (c.height[0][1] - from.y) * e) }
  // The close shot stands where it sees the avatar unobstructed and the swing there is clear and short, and turns the way that
  // leaves most room to pull away inside the scene; a spot at the edge pulls out less far.
  let best = { start: face + c.angles[0], turn: 1, room: 0, score: -Infinity }
  c.angles.forEach((angle, index) => {
    const start = face + angle, swing = swingTo(start)
    const shot = (sightBlocked(at(start, c.distance[0][1], c.height[0][1]), look) ? 0 : 1000) + ([.25, .5, .75].every(u => !sightBlocked(swingAt(swing, u), look)) ? 400 : 0)
    for (const turn of [1, -1]) {
      const space = room(chest, start + turn * c.orbit.degrees), score = shot + Math.min(space, end) - index * 2 - Math.abs(swing) / 20 - (turn < 0 ? 1 : 0)
      if (score > best.score) best = { start, turn, room: space, score }
    }
  })
  const swing = swingTo(best.start), reach = Math.min(1, Math.max(.35, best.room / end))
  const distanceAt = (t: number) => profile(c.distance, t) * (1 - (1 - reach) * Math.max(0, Math.min(1, (t - c.closeAt) / (c.duration - c.closeAt))))
  const angleAt = (t: number) => best.start + best.turn * c.orbit.degrees * profile([[c.orbit.from, 0], [c.duration, 1]], t)
  const focusAt = (t: number) => mix(look, center, c.focus.toHeart * profile([[c.focus.from, 0], [c.duration, 1]], t))
  return playCinematic(() => {
    const keys: CinematicKey[] = []
    for (let t = c.sample; t < c.closeAt - 1e-6; t += c.sample) keys.push({ t, position: swingAt(swing, t / c.closeAt), focus: look })
    for (let t = c.closeAt; t <= c.duration + 1e-6; t += c.sample) keys.push({ t, position: at(angleAt(t), distanceAt(t), profile(c.height, t)), focus: focusAt(t) })
    return { id: 'zoomOut', title: 'ONE EXPLORER · ONE WORLD', caption: 'Every journey through Novaterra starts with you.', keys }
  })
}
