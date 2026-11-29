import { Billboard, BillboardMode, engine, Entity, Material, MeshRenderer, TextShape, Transform } from '@dcl/sdk/ecs'
import { Color4, Quaternion, Vector3 } from '@dcl/sdk/math'
import { playActionSound } from './audio'
import { getEnemies } from './gameState'
import { room } from './shared/pandoraMessages'
import { DETECTOR_MARKER_SECONDS } from './shared/workbench'

// Tech Detector result: a glowing marker with the agent's name and distance floats over the closest wild agent for a few
// seconds and follows it while it moves. If the server found nothing, it only sends a message (shown by the HUD).
let marker: Entity | undefined, label: Entity | undefined
let target = { id: '', name: '', x: 0, y: 0, z: 0 }, remaining = 0, age = 0

export function setupDetectorMarker() {
  marker = engine.addEntity()
  Transform.create(marker, { position: Vector3.create(0, -10, 0), scale: Vector3.Zero() })
  MeshRenderer.setBox(marker)
  Material.setPbrMaterial(marker, { albedoColor: Color4.create(0.2, 0.95, 1, 1), emissiveColor: Color4.create(0.2, 0.95, 1, 1), emissiveIntensity: 3 })
  label = engine.addEntity()
  Transform.create(label, { position: Vector3.create(0, -10, 0), scale: Vector3.create(0.6, 0.6, 0.6) })
  TextShape.create(label, { text: '', fontSize: 5, textColor: Color4.create(0.6, 1, 1, 1), outlineColor: { r: 0, g: 0, b: 0 }, outlineWidth: 0.25 })
  Billboard.create(label, { billboardMode: BillboardMode.BM_ALL })
  room.onMessage('scanResult', data => {
    if (!data.found) return
    target = { id: data.id, name: data.name, x: data.x, y: data.y, z: data.z }
    remaining = DETECTOR_MARKER_SECONDS; age = 0
    playActionSound('pickup')
  })
  engine.addSystem(dt => {
    if (remaining <= 0 || !marker || !label) return
    remaining = Math.max(0, remaining - dt); age += dt
    if (remaining === 0) { Transform.getMutable(marker).scale = Vector3.Zero(); Transform.getMutable(label).position = Vector3.create(0, -10, 0); TextShape.getMutable(label).text = ''; return }
    const live = getEnemies().find(enemy => enemy.id === target.id && enemy.health > 0)
    if (live) target = { ...target, x: live.position.x, y: live.position.y, z: live.position.z }
    const player = Transform.getOrNull(engine.PlayerEntity)?.position
    const distance = player ? Math.round(Math.hypot(player.x - target.x, player.z - target.z)) : 0
    const fade = Math.min(1, remaining / 1.2), size = 0.4 * fade
    const top = target.y + 3.2 + 0.15 * Math.sin(age * 3)
    const transform = Transform.getMutable(marker)
    transform.position = Vector3.create(target.x, top, target.z)
    transform.rotation = Quaternion.fromEulerDegrees(45, (age * 120) % 360, 45)
    transform.scale = Vector3.create(size, size, size)
    Transform.getMutable(label).position = Vector3.create(target.x, top + 0.7, target.z)
    const text = TextShape.getMutable(label)
    text.text = `${target.name.toUpperCase()} · ${distance} m`
  }, undefined, 'pandora-detector-marker')
}
