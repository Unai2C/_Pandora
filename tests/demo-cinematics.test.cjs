const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), ts = require('typescript')
const math = { exports: {} }; vm.runInNewContext(require('esbuild').buildSync({ entryPoints: ['@dcl/sdk/math'], bundle: true, platform: 'node', format: 'cjs', write: false }).outputFiles[0].text, { module: math, exports: math.exports, require })
const { Vector3, Quaternion } = math.exports
// The rock-top perches of ambientLife.ts.
const PERCHES = [[86.21, 2.53, 27.75], [71.98, 4.10, 27.69], [51.13, 3.37, 133.6], [28.36, 3.6, 116.84], [92.12, 4.91, 150.15], [136.17, 3.37, 129.81]]
const DT = 1 / 30

// The director, the two demo sequences and the real bird loop, terrain and layout, over a minimal ECS.
function harness() {
  let next = 10, intro = false, down = false, pressed = false, main = {}, frozen = false
  const horde = { phase: 'idle', portal: undefined }, enemies = [], player = { tutorialStage: 6, training: 0 }
  const transforms = new Map(), systems = [], messages = [], cache = new Map(), birds = []
  const ecs = {
    engine: { CameraEntity: 2, PlayerEntity: 1, RootEntity: 0, addEntity: () => next++, removeEntity: id => transforms.delete(id), addSystem: fn => systems.push(fn) },
    Transform: { create: (id, v) => transforms.set(id, { position: { ...v.position }, rotation: v.rotation ? { ...v.rotation } : Quaternion.Identity() }), get: id => transforms.get(id), getOrNull: id => transforms.get(id) ?? null, getMutable: id => transforms.get(id) },
    VirtualCamera: { create() {} }, MainCamera: { createOrReplace: (_id, v) => { main = v }, getOrNull: () => main },
    InputModifier: { Mode: { Standard: v => v }, createOrReplace: () => { frozen = true }, deleteFrom: () => { frozen = false } },
    InputAction: { IA_PRIMARY: 'E' }, PointerEventType: { PET_DOWN: 1 }, inputSystem: { isTriggered: () => { const v = pressed; pressed = false; return v } },
    Animator: { createOrReplace() {} }, GltfContainer: { create() {} }
  }
  const lock = { locked: false }
  function load(file) {
    file = path.resolve(file)
    if (cache.has(file)) return cache.get(file)
    const exports = {}; cache.set(file, exports)
    const code = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText
    vm.runInNewContext(code, { exports, console, require: id => {
      if (id === '@dcl/sdk/ecs') return ecs
      if (id === '@dcl/sdk/math') return math.exports
      if (id === './tutorial') return { isIntroActive: () => intro }
      if (id === './playerDeath') return { isPlayerDown: () => down }
      if (id === './gameState') return { isResourceAvailable: () => true, showLocalMessage: text => messages.push(text), getHorde: () => horde, getEnemies: () => enemies, getPlayer: () => player }
      if (id === './cinematicLock') return { isCinematicLocked: () => lock.locked, setCinematicLocked: v => { lock.locked = v } }
      if (id === './ambientLife') return { getAmbientBirds: () => birds }
      if (id.endsWith('shared/recovery')) return { HEALING_TREE: { x: 80, y: 2.7, z: 79.8, radius: 5.5 } }
      return load(path.resolve(path.dirname(file), id + '.ts'))
    } }, { filename: file })
    return exports
  }
  const director = load('src/cinematicDirector.ts'), demo = load('src/demoCinematics.ts'), landing = load('src/hordeCinematic.ts'), birdLoop = load('src/birdLoop.ts'), terrain = load('src/shared/terrainGrid.ts')
  PERCHES.forEach(([x, y, z], index) => birds.push(birdLoop.createBirdLoop(Vector3.create(x, y, z), index * 73, index * 104729 + 13, 6, 4)))
  director.setupCinematicDirector(); landing.setupHordeCinematic()
  // The explorer stands on the ground (Transform at the chest) with the usual third-person camera behind them.
  const place = (x, z, yaw = 0) => {
    const y = terrain.groundHeight(x, z) + .88, q = Quaternion.fromEulerDegrees(0, yaw, 0), f = Vector3.rotate(Vector3.Forward(), q)
    transforms.set(1, { position: { x, y, z }, rotation: q })
    const camera = { x: x - f.x * 4, y: y + 1.2, z: z - f.z * 4 }
    transforms.set(2, { position: camera, rotation: Quaternion.lookRotation(Vector3.subtract({ x, y, z }, camera)) })
  }
  const tick = () => { for (const bird of birds) birdLoop.updateBirdLoop(bird, DT, false); systems.forEach(fn => fn(DT)) }
  const camera = () => main.virtualCameraEntity !== undefined ? transforms.get(main.virtualCameraEntity) : undefined
  // A horde lands the way the server sends it: the portal, then its Zeno, each still behind the arch for a while.
  const land = (portal, count = 3) => {
    const now = Date.now()
    for (let i = 0; i < count; i++) enemies.push({ id: 'zeno-' + i, appearUntil: now + 2000 + i * 900 + 1200, health: 80, position: { x: portal.x, y: portal.y, z: portal.z } })
    horde.phase = 'active'; horde.portal = portal
  }
  return { land, horde, player, director, demo, terrain, birds, at: id => transforms.get(id).position, messages, place, tick, camera, lock, frozen: () => frozen, main: () => main, press: () => { pressed = true }, setIntro: v => { intro = v }, setDown: v => { down = v } }
}
const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w))) * 180 / Math.PI
// Plays the running sequence to its end, checking every frame: above the ground, no jumps of position or view outside a dip
// to black, and the camera's whole path returned.
function playOut(h, limit = 12) {
  const path = []
  let previous
  for (let frame = 0; frame < limit / DT && h.director.isCinematicPlaying(); frame++) {
    h.tick()
    const overlay = h.director.getCinematicOverlay(), cam = h.camera()
    if (!cam) continue
    const p = cam.position, kind = h.terrain.groundKind(p.x, p.z)
    if (kind !== 3) assert.ok(p.y >= h.terrain.groundHeight(p.x, p.z) + .4 - 1e-6, `under the ground at ${JSON.stringify(p)}`)
    if (previous && overlay.fade < .95) {
      assert.ok(Vector3.distance(previous.position, p) < 2.2, `position jump of ${Vector3.distance(previous.position, p).toFixed(2)} m`)
      assert.ok(angle(previous.rotation, cam.rotation) < 9, `view jump of ${angle(previous.rotation, cam.rotation).toFixed(1)} degrees`)
    }
    previous = { position: { ...p }, rotation: { ...cam.rotation } }
    path.push({ position: { ...p }, rotation: { ...cam.rotation }, fade: overlay.fade, active: overlay.active })
  }
  return path
}
const restored = h => { assert.equal(h.director.isCinematicPlaying(), false); assert.equal(h.main().virtualCameraEntity, undefined); assert.equal(h.frozen(), false); assert.equal(h.lock.locked, false) }

test('BIRDS CINEMATIC closes on a real bird, rides with it, rises and ends on a high view of the city, then gives everything back', () => {
  for (const [x, z] of [[80, 95], [84, 40], [40, 120], [130, 128]]) {
    const h = harness(); h.place(x, z)
    assert.equal(h.demo.playBirdsCinematic(), true)
    assert.equal(h.lock.locked, true); assert.equal(h.frozen(), true); assert.ok(h.camera())
    const path = playOut(h).filter(f => f.active)
    // About seven seconds and the closing fade, then the fade back in.
    assert.ok(Math.abs(path.length * DT - 7.45) < .2, `active for ${(path.length * DT).toFixed(2)} s`)
    const end = path.at(-1), forward = Vector3.rotate(Vector3.Forward(), end.rotation)
    assert.ok(end.position.y > 40, `panorama height ${end.position.y}`)
    assert.ok(forward.y < -.4, 'it looks down over the city')
    assert.ok(Math.hypot(end.position.x - 80, end.position.z - 79.8) < 46, 'the panorama frames the tree')
    restored(h)
  }
})
test('while following, a bird stays close in front of the lens', () => {
  const h = harness(); h.place(84, 40)
  assert.equal(h.demo.playBirdsCinematic(), true)
  for (let t = 0; t < 3; t += DT) {
    h.tick()
    if (t < 1.1) continue
    const cam = h.camera(), forward = Vector3.rotate(Vector3.Forward(), cam.rotation)
    const best = Math.min(...h.birds.map(b => { const p = h.at(b.entity), d = Vector3.subtract(p, cam.position), length = Vector3.length(d); return Vector3.dot(d, forward) / length > .85 ? length : Infinity }))
    assert.ok(best < 5, `nearest framed bird at ${best.toFixed(2)} m, t ${t.toFixed(2)}`)
  }
})
test('PLAYER ZOOM OUT starts on the avatar and pulls out over Novaterra from anywhere, never through the avatar', () => {
  for (const [x, z, yaw] of [[80, 95, 0], [84, 98, 180], [20, 30, 45], [140, 140, 225], [110, 60, 90], [60, 120, 300]]) {
    const h = harness(); h.place(x, z, yaw)
    const chest = { ...h.at(1) }
    assert.equal(h.demo.playZoomOutCinematic(), true)
    const path = playOut(h).filter(f => f.active)
    assert.ok(Math.abs(path.length * DT - 8.45) < .2, `active for ${(path.length * DT).toFixed(2)} s`)
    const at = s => path[Math.min(path.length - 1, Math.round(s / DT))]
    const close = Vector3.distance(at(1).position, chest)
    // 2.6 m away; on broken ground (a hilltop) the camera may stand higher to keep clear of the slope.
    assert.ok(close > 2 && close < 4.6, `close shot at ${close.toFixed(2)} m`)
    for (const f of path) assert.ok(Vector3.distance(f.position, chest) > 1.4, 'never through the avatar')
    // It keeps pulling away and rising, and ends high, well inside the scene.
    assert.ok(Vector3.distance(at(3).position, chest) > close + 3); assert.ok(Vector3.distance(at(6).position, chest) > Vector3.distance(at(3).position, chest) + 10)
    const end = path.at(-1).position
    assert.ok(end.y - chest.y > 30, `final height ${(end.y - chest.y).toFixed(1)}`)
    assert.ok(end.x >= 6 && end.x <= 154 && end.z >= 6 && end.z <= 154)
    // The first second shows the avatar: the lens points at it.
    const f1 = Vector3.rotate(Vector3.Forward(), at(1.1).rotation), to = Vector3.normalize(Vector3.subtract(chest, at(1.1).position))
    assert.ok(Vector3.dot(f1, to) > .97, 'framed on the avatar')
    assert.deepEqual(h.at(1), chest, 'the avatar is never moved')
    restored(h)
  }
})
test('only one cinematic at a time; each can be replayed', () => {
  const h = harness(); h.place(80, 95)
  assert.equal(h.demo.playZoomOutCinematic(), true)
  assert.equal(h.demo.playBirdsCinematic(), false); assert.equal(h.demo.playZoomOutCinematic(), false)
  assert.match(h.messages.at(-1), /already playing/)
  playOut(h); restored(h)
  for (let i = 0; i < 3; i++) { assert.equal(h.demo.playBirdsCinematic(), true); playOut(h); restored(h); assert.equal(h.demo.playZoomOutCinematic(), true); playOut(h); restored(h) }
  // Another sequence (the tree, a tutorial briefing) holding the camera blocks them too.
  h.lock.locked = true; assert.equal(h.demo.playBirdsCinematic(), false); assert.match(h.messages.at(-1), /Another cinematic/)
})
test('SKIP closes through black and restores; Reset or a defeat hands back at once without freeing the controls', () => {
  for (const play of ['playBirdsCinematic', 'playZoomOutCinematic']) {
    const h = harness(); h.place(80, 95)
    h.demo[play](); for (let i = 0; i < 60; i++) h.tick()
    h.press(); h.tick(); assert.equal(h.director.getCinematicOverlay().canSkip, false)
    for (let i = 0; i < 15; i++) h.tick()
    assert.equal(h.main().virtualCameraEntity, undefined, 'camera back under the black'); assert.ok(h.director.getCinematicOverlay().fade > .5)
    for (let i = 0; i < 20; i++) h.tick()
    restored(h)
    for (const cause of ['intro', 'down']) {
      h.demo[play](); for (let i = 0; i < 90; i++) h.tick()
      if (cause === 'intro') h.setIntro(true); else h.setDown(true)
      h.tick()
      assert.equal(h.director.isCinematicPlaying(), false); assert.equal(h.main().virtualCameraEntity, undefined); assert.equal(h.lock.locked, false)
      assert.equal(h.frozen(), true, 'the intro or the death screen keeps its own input lock')
      assert.equal(h.demo[play](), false)
      h.setIntro(false); h.setDown(false)
      assert.equal(h.demo[play](), true); playOut(h); restored(h)
    }
  }
})

test('when a horde lands the camera flies to the portal, pushes in beside the Zeno path and holds until the last is out', () => {
  // Portals as the server places them: about 30 m from the tree, facing it.
  for (const [angle, count] of [[0, 3], [2, 5], [4, 10]]) {
    const x = 80 + Math.cos(angle) * 30, z = 82.5 + Math.sin(angle) * 30, yaw = Math.atan2(80 - x, 79.8 - z) * 180 / Math.PI
    const h = harness(); h.place(80, 95)
    const portal = { x, y: h.terrain.groundHeight(x, z), z, yaw }, f = { x: Math.sin(yaw * Math.PI / 180), z: Math.cos(yaw * Math.PI / 180) }
    h.land(portal, count); h.tick()
    assert.equal(h.director.isCinematicPlaying(), true); assert.equal(h.director.getCinematicOverlay().title, 'THE ZENO HAVE LANDED')
    const path = playOut(h).filter(p => p.active), at = s => path[Math.min(path.length - 1, Math.round(s / DT))].position
    const ahead = p => (p.x - portal.x) * f.x + (p.z - portal.z) * f.z, side = p => Math.abs((p.x - portal.x) * f.z - (p.z - portal.z) * f.x)
    const expected = Math.max(4.5, Math.min(10, 2 + (count - 1) * .9 + 1.2 + .9)) + .45
    assert.ok(Math.abs(path.length * DT - expected) < .25, `${(path.length * DT).toFixed(2)} s for ${count} Zeno`)
    // In front of the arch, closer at the push than at the wide shot, and off the line the Zeno march along.
    assert.ok(ahead(at(1.8)) > 12 && ahead(at(3.2)) < 9.5 && ahead(at(3.2)) > 5, 'pushes in on the portal')
    for (const s of [3.2, path.length * DT - .5]) assert.ok(side(at(s)) > 2.5, 'beside the Zeno path')
    const end = path.at(-1), look = Vector3.rotate(Vector3.Forward(), end.rotation), toExit = Vector3.normalize(Vector3.subtract({ x: portal.x + f.x * 1.6, y: portal.y + 1.8, z: portal.z + f.z * 1.6 }, end.position))
    assert.ok(Vector3.dot(look, toExit) > .9, 'looking at the Zeno coming out')
    restored(h)
  }
})
test('the landing plays once, only at the landing, only for those who face hordes, and never over another sequence', () => {
  const portal = { x: 110, y: 1.5, z: 82.5, yaw: -90 }
  let h = harness(); h.place(80, 95); h.land(portal); h.tick(); playOut(h); restored(h)
  for (let i = 0; i < 60; i++) h.tick(); assert.equal(h.director.isCinematicPlaying(), false, 'not again during the same horde')
  h = harness(); h.place(80, 95); h.player.tutorialStage = 4; h.land(portal); h.tick(); assert.equal(h.director.isCinematicPlaying(), false, 'tutorial')
  h = harness(); h.place(80, 95); h.lock.locked = true; h.land(portal); h.tick(); assert.equal(h.director.isCinematicPlaying(), false, 'another sequence')
  // Joining a horde already under way: its Zeno are out, nothing plays.
  h = harness(); h.place(80, 95); h.horde.phase = 'active'; h.horde.portal = portal; h.tick(); for (let i = 0; i < 40; i++) h.tick(); assert.equal(h.director.isCinematicPlaying(), false, 'old news')
  // Skippable like the others.
  h = harness(); h.place(80, 95); h.land(portal); h.tick(); h.press(); for (let i = 0; i < 40; i++) h.tick(); restored(h)
})
